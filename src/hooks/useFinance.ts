import { createContext, createElement, useContext, useRef, useState, useCallback, useEffect, type ReactNode } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  loadFinanceData, saveFinanceData,
  addTransaction, addTransactions, deleteTransaction, editTransaction,
  addGoal, updateGoal, deleteGoal,
  addRecurring, addRecurringAndApply, deleteRecurring, editRecurring, applyRecurring,
  addBucket, deleteBucket, updateBucket, addBucketItem, deleteBucketItem, markBucketItemAdded,
  setBucketItemCategory,
  addFinanceCategory, removeFinanceCategory,
  setStartingBalance, setMonthlyIncome,
  DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES,
  type FinanceData, type Transaction, type FinanceGoal, type RecurringTransaction,
  type BudgetBucket, type BucketItem, type BucketCategory, type FinanceCategory, type TransactionType,
} from '@/services/financeService'
import { supabase } from '@/lib/supabase'
import { backupFinance, sameFinance, mergeFinance, pushFinance, FINANCE_CONFLICT, readFinance, type FinanceSnapshot, downloadFinanceBackup, decodeFinancePending, saveFinancePending, clearFinancePending } from '@/lib/financeSync'

const EMPTY: FinanceData = {
  transactions: [], goals: [], recurring: [], buckets: [],
  incomeCategories: DEFAULT_INCOME_CATEGORIES,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  startingBalance: 0, startingBalanceDate: null,
  monthlyIncome: 0, budgets: {},
}

function normalizeFinance(value: FinanceData | null): FinanceData {
  return { ...EMPTY, ...value,
    buckets: value?.buckets ?? [],
    // A removed subscription never comes back, whichever path the document arrived by.
    recurring: (value?.recurring ?? []).filter(r => !(value?.deletedRecurring ?? []).includes(r.id)),
    deletedRecurring: value?.deletedRecurring ?? [],
    incomeCategories: value?.incomeCategories ?? DEFAULT_INCOME_CATEGORIES,
    expenseCategories: value?.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES,
  }
}

const message = (e: unknown, fallback: string) =>
  e && typeof e === 'object' && 'message' in e ? String(e.message) : fallback

// What the server is known to hold, per signed-in user. `synced` is the merge
// base: the last document this browser and the server agreed on.
interface FinanceSession { userId: string | undefined; remote: FinanceSnapshot | null; synced: FinanceData | null }

// Missing or malformed dates count as last year, so old undated records land in
// history instead of the fresh year; future dates count as this year.
export function yearOf(date: string | null | undefined, thisYear: number): number {
  const y = Number((date ?? '').slice(0, 4))
  if (!Number.isInteger(y) || y < 1900) return thisYear - 1
  return Math.min(y, thisYear)
}

function balanceForYear(data: FinanceData, year: number, thisYear: number): { amount: number; date: string } | null {
  const own = data.yearBalances?.[String(year)]
  if (own !== undefined) return { amount: own, date: `${year}-01-01` }
  // The legacy pair belongs to its own year; an undated one counts as last year, like other undated records.
  if ((data.startingBalanceDate || data.startingBalance) && yearOf(data.startingBalanceDate, thisYear) === year) {
    return { amount: data.startingBalance, date: data.startingBalanceDate ?? `${year}-01-01` }
  }
  return null
}

function pastYears(data: FinanceData, thisYear: number): number[] {
  const years = new Set<number>()
  for (const t of data.transactions) years.add(yearOf(t.date, thisYear))
  for (const b of data.buckets ?? []) years.add(yearOf(b.createdAt, thisYear))
  if (data.startingBalanceDate) years.add(yearOf(data.startingBalanceDate, thisYear))
  years.delete(thisYear)
  return [...years].sort((a, b) => b - a)
}

function useFinanceState() {
  const { user } = useAuth()

  // Retain the user cache while the authenticated remote load completes.
  const [data, setData] = useState<FinanceData>(() =>
    user ? loadFinanceData(user.id) : { ...EMPTY }
  )

  const [loading, setLoading] = useState(true)
  // Finance shows one calendar year at a time. Nothing is deleted at New Year:
  // older years are only filtered out and stay reachable from Settings.
  // Kept in memory so reopening the app always lands on the current year.
  // null means "the current year", so a tab left open over New Year rolls forward.
  const thisYear = new Date().getFullYear()
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const viewYear = selectedYear ?? thisYear
  const setViewYear = (year: number) => setSelectedYear(year === thisYear ? null : year)
  const yearBalance = balanceForYear(data, viewYear, thisYear)
  const [error, setError] = useState<string | null>(null)
  const current = useRef(data)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())
  const loadToken = useRef(0)
  const lastLoad = useRef(0)
  const pending = useRef<FinanceData | null>(null)
  const storageFailed = useRef(false)
  const sync = useRef<FinanceSession>({ userId: user?.id, remote: null, synced: null })
  const userId = user?.id

  // Make a document the one this browser shows, caches and still owes the
  // server. Local storage failing is recorded, never thrown: an edit that only
  // reaches the server is still better than a refused edit.
  const commit = useCallback((owner: string, next: FinanceData, session: FinanceSession) => {
    const normalized = normalizeFinance(next)
    current.current = normalized
    const owed = !sameFinance(session.synced, normalized)
    pending.current = owed ? normalized : null
    setData(normalized)
    try {
      saveFinanceData(owner, normalized)
      if (owed) saveFinancePending(owner, normalized, session.synced)
      else clearFinancePending(owner, normalized)
      storageFailed.current = false
    } catch { storageFailed.current = true }
    return normalized
  }, [])

  // Send whatever this browser now holds to the server, combining it with any
  // edit another device made in the meantime. Never drops the user's edit.
  const flush = useCallback((session: FinanceSession) => {
    const owner = session.userId
    if (!owner) return
    writeQueue.current = writeQueue.current.catch(() => {}).then(async () => {
      let settled = false
      for (let attempt = 0; attempt < 8 && !settled; attempt++) {
        if (session !== sync.current) return
        const doc = current.current
        if (sameFinance(session.synced, doc)) { settled = true; break }
        const push = await pushFinance(owner, doc, session.synced, session.remote)
        session.remote = push.snapshot
        session.synced = push.snapshot.data
        try { localStorage.setItem(`finance_synced_${owner}`, JSON.stringify(push.snapshot.data)) } catch { /* storage full; the server copy is authoritative anyway */ }
        if (session !== sync.current) return
        const server = normalizeFinance(push.snapshot.data)
        // Edits that arrived while the write was in flight get replayed on top
        // of what the server accepted, then pushed on the next pass.
        if (current.current !== doc) { if (push.merged) commit(owner, mergeFinance(doc, current.current, server), session) }
        else { if (push.merged) commit(owner, server, session); else commit(owner, doc, session); settled = true }
      }
      if (session !== sync.current) return
      if (!settled) throw new Error('Finance changes could not be saved after several tries. They are kept on this device — retry when your connection is stable.')
      setError(null)
    }).catch(e => {
      // The edit stays in state and in finance_pending_<user>; a retry, the
      // next focus or regained connectivity replays it.
      if (session === sync.current) setError(message(e, 'Finance changes are saved on this device but could not sync. Retry when online.'))
    })
  }, [commit])

  const load = useCallback(async (useServer = false) => {
    const token = ++loadToken.current
    if (!userId) { setLoading(false); return }
    const session = sync.current
    lastLoad.current = Date.now()
    setLoading(true)
    setError(null)
    try {
      const started = current.current
      await writeQueue.current
      if (token !== loadToken.current || session !== sync.current) return
      const snapshot = await readFinance(userId)
      if (token !== loadToken.current || session !== sync.current) return
      const remote = snapshot?.data ?? null
      const localRaw = localStorage.getItem(`finance_${userId}`)
      const pendingRaw = localStorage.getItem(`finance_pending_${userId}`)
      backupFinance(userId, 'local', localRaw)
      backupFinance(userId, 'pending', pendingRaw)
      backupFinance(userId, 'server', remote)
      const baselineRaw = localStorage.getItem(`finance_synced_${userId}`)
      const baseline = baselineRaw ? JSON.parse(baselineRaw) as FinanceData : null
      const local = localRaw ? JSON.parse(localRaw) as FinanceData : null
      const savedPending = useServer ? null : decodeFinancePending(pendingRaw)
      if (useServer && !remote) throw new Error('No server copy is available. Your local records are preserved.')

      // Combine this browser's copy with the server's instead of forcing a
      // choice: a record only one side has is kept unless the base proves it
      // was deleted. Without a base (legacy caches) nothing is dropped.
      let finData = normalizeFinance(useServer ? remote : savedPending?.data ?? local ?? remote)
      if (!useServer && remote && !sameFinance(finData, remote)) {
        const base = savedPending?.hasBase ? savedPending.base : baseline
        finData = normalizeFinance(mergeFinance(base, finData, normalizeFinance(remote)))
      }
      const { data: withRecurring } = applyRecurring(finData, format(new Date(), 'yyyy-MM-dd'))
      finData = withRecurring

      let latest = snapshot
      if (!sameFinance(finData, remote)) {
        const push = await pushFinance(userId, finData, remote, snapshot)
        latest = push.snapshot
        finData = normalizeFinance(push.snapshot.data)
      }
      if (token !== loadToken.current || session !== sync.current) return
      session.remote = latest
      session.synced = latest?.data ?? null
      try { localStorage.setItem(`finance_synced_${userId}`, JSON.stringify(session.synced)) } catch { /* storage full */ }
      if (savedPending) clearFinancePending(userId, savedPending.data)
      // An edit made while this load ran must survive it.
      if (current.current !== started) finData = mergeFinance(started, current.current, finData)
      commit(userId, finData, session)
      flush(session)
    } catch (e) {
      if (token === loadToken.current) setError(message(e, 'Could not load Finance. Please retry.'))
    } finally { if (token === loadToken.current) setLoading(false) }
  }, [userId, commit, flush])

  useEffect(() => {
    sync.current = { userId, remote: null, synced: null }
    try {
      const savedPending = userId ? localStorage.getItem(`finance_pending_${userId}`) : null
      pending.current = decodeFinancePending(savedPending)?.data ?? null
    } catch { pending.current = null }
    current.current = userId ? loadFinanceData(userId) : { ...EMPTY }
    setData(current.current)
    void load()
    const onStorage = (event: StorageEvent) => { if (event.key === `finance_${userId}`) void load() }
    const onOnline = () => { void load() }
    // Returning to a tab left open for hours should pick up other devices, but
    // not re-read on every alt-tab.
    const onFocus = () => { if (Date.now() - lastLoad.current > 15_000) void load() }
    const channel = userId ? supabase.channel(`finance:${userId}`).on('postgres_changes', {event:'*',schema:'public',table:'user_kv',filter:`user_id=eq.${userId}`}, payload => {
      const row = payload.new as {key?:string;data?:FinanceData}
      // jsonb reorders keys, so only a real difference may trigger a reload.
      if (row.key === 'finance' && !pending.current && !sameFinance(row.data, current.current)) void load()
    }).subscribe() : null
    window.addEventListener('storage', onStorage)
    window.addEventListener('online', onOnline)
    window.addEventListener('focus', onFocus)
    return () => { ++loadToken.current; if(channel)void supabase.removeChannel(channel); window.removeEventListener('storage', onStorage); window.removeEventListener('online', onOnline); window.removeEventListener('focus', onFocus) }
  }, [load, userId])

  // An edit is applied and queued unconditionally — including while a load is
  // in flight or after a failed sync. Dropping it silently is what made new
  // trip expenses disappear.
  const persist = useCallback((next: FinanceData) => {
    if (!userId) return
    const session = sync.current
    try { backupFinance(userId, 'before_edit', localStorage.getItem(`finance_${userId}`)) } catch { /* history is best effort */ }
    commit(userId, next, session)
    if (storageFailed.current) setError('This browser could not keep a local copy of your change. It is still being sent to the server — free up storage before entering more expenses.')
    flush(session)
  }, [userId, commit, flush])

  return {
    loading, error, reload: () => load(),
    conflict: error === FINANCE_CONFLICT,
    useServerCopy: () => load(true),
    downloadBackup: () => { if (userId) downloadFinanceBackup(userId) },
    data,
    thisYear,
    viewYear,
    setViewYear,
    isPastYear: viewYear !== thisYear,
    pastYears: pastYears(data, thisYear),
    allTransactions: data.transactions,
    transactions: data.transactions.filter(t => yearOf(t.date, thisYear) === viewYear),
    goals: data.goals,
    recurring: data.recurring,
    // A whole trip belongs to the year it was created in.
    buckets: (data.buckets ?? []).filter(b => yearOf(b.createdAt, thisYear) === viewYear),
    incomeCategories: data.incomeCategories ?? DEFAULT_INCOME_CATEGORIES,
    expenseCategories: data.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES,
    // A bank balance only seeds the year it was set for; every other year starts from $0.
    startingBalance: yearBalance?.amount ?? 0,
    startingBalanceDate: yearBalance?.date ?? null,
    monthlyIncome: data.monthlyIncome,
    budgets: data.budgets,

    addTransaction: (tx: Omit<Transaction, 'id'>) => persist(addTransaction(current.current, tx)),
    addTransactions: (txs: Omit<Transaction, 'id'>[]) => persist(addTransactions(current.current, txs)),
    deleteTransaction: (id: string) => persist(deleteTransaction(current.current, id)),
    editTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) =>
      persist(editTransaction(current.current, id, patch)),

    addGoal: (goal: Omit<FinanceGoal, 'id'>) => persist(addGoal(current.current, goal)),
    updateGoal: (id: string, patch: Partial<Omit<FinanceGoal, 'id'>>) =>
      persist(updateGoal(current.current, id, patch)),
    deleteGoal: (id: string) => persist(deleteGoal(current.current, id)),

    addRecurring: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>) =>
      persist(addRecurring(current.current, r)),
    addRecurringAndTransaction: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>, tx: Omit<Transaction, 'id'>) =>
      persist(addRecurringAndApply(current.current, r, tx)),
    deleteRecurring: (id: string) => persist(deleteRecurring(current.current, id)),
    editRecurring: (id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'appliedMonths'>>) =>
      persist(editRecurring(current.current, id, patch)),

    addBucket: (b: Omit<BudgetBucket, 'id' | 'items' | 'createdAt'>) => persist(addBucket(current.current, b)),
    deleteBucket: (id: string) => persist(deleteBucket(current.current, id)),
    updateBucket: (id: string, patch: Partial<Pick<BudgetBucket, 'name' | 'emoji' | 'color'>>) =>
      persist(updateBucket(current.current, id, patch)),
    addBucketItem: (bucketId: string, item: Omit<BucketItem, 'id' | 'addedToTracker'>) =>
      persist(addBucketItem(current.current, bucketId, item)),
    deleteBucketItem: (bucketId: string, itemId: string) =>
      persist(deleteBucketItem(current.current, bucketId, itemId)),
    setBucketItemCategory: (bucketId: string, itemId: string, category: BucketCategory) =>
      persist(setBucketItemCategory(current.current, bucketId, itemId, category)),
    markBucketItemAdded: (bucketId: string, itemId: string, tx: Omit<Transaction, 'id'>) => {
      const withTx = addTransaction(current.current, tx)
      persist(markBucketItemAdded(withTx, bucketId, itemId))
    },

    addCategory: (type: TransactionType, cat: FinanceCategory) =>
      persist(addFinanceCategory(current.current, type, cat)),
    removeCategory: (type: TransactionType, value: string) =>
      persist(removeFinanceCategory(current.current, type, value)),

    setupBalance: (amount: number, date: string) =>
      persist(setStartingBalance(current.current, amount, date)),
    setupIncome: (income: number) =>
      persist(setMonthlyIncome(current.current, income)),
  }
}

const FinanceContext = createContext<ReturnType<typeof useFinanceState> | null>(null)
export function FinanceProvider({ children }: { children: ReactNode }) {
  const value = useFinanceState()
  return createElement(FinanceContext.Provider, { value }, children)
}
export function useFinance() {
  const value = useContext(FinanceContext)
  if (!value) throw new Error('FinanceProvider is missing')
  return value
}
