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
import { backupFinance, sameFinance, writeFinance, FINANCE_CONFLICT, readFinance, type FinanceSnapshot, downloadFinanceBackup, decodeFinancePending, saveFinancePending, clearFinancePending } from '@/lib/financeSync'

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
    incomeCategories: value?.incomeCategories ?? DEFAULT_INCOME_CATEGORIES,
    expenseCategories: value?.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES,
  }
}

function useFinanceState() {
  const { user } = useAuth()

  // Retain the user cache while the authenticated remote load completes.
  const [data, setData] = useState<FinanceData>(() =>
    user ? loadFinanceData(user.id) : { ...EMPTY }
  )

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const current = useRef(data)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())
  const generation = useRef(0)
  const pending = useRef<FinanceData | null>(null)
  const sync = useRef<{ userId: string | undefined; remote: FinanceSnapshot | null; ready: boolean }>({ userId: user?.id, remote: null, ready: false })
  const userId = user?.id
  const load = useCallback(async (useServer = false) => {
    const token = ++generation.current
    if (!userId) { setLoading(false); return }
    setLoading(true)
    setError(null)
    try {
      const session = sync.current
      await writeQueue.current
      if (token !== generation.current) return
      session.ready = false
      const snapshot = await readFinance(userId)
      const remote = snapshot?.data ?? null
      if (token !== generation.current) return
      const localRaw = localStorage.getItem(`finance_${userId}`)
      const pendingRaw = localStorage.getItem(`finance_pending_${userId}`)
      backupFinance(userId, 'local', localRaw)
      backupFinance(userId, 'pending', pendingRaw)
      backupFinance(userId, 'server', remote)
      const baselineRaw = localStorage.getItem(`finance_synced_${userId}`)
      const baseline = baselineRaw ? JSON.parse(baselineRaw) as FinanceData : null
      const local = localRaw ? JSON.parse(localRaw) as FinanceData : null
      const savedPending = decodeFinancePending(pendingRaw)
      const unsynced = useServer ? null : savedPending?.data ?? pending.current
      // A legacy cache may contain lost records. Never silently choose either copy.
      if (!useServer && remote && local && !sameFinance(normalizeFinance(remote), normalizeFinance(local)) && (!baselineRaw || !sameFinance(normalizeFinance(local), normalizeFinance(baseline)))) {
        if (!unsynced || !savedPending?.hasBase || !sameFinance(normalizeFinance(remote), normalizeFinance(savedPending.base))) throw new Error(FINANCE_CONFLICT)
      }
      let latest = snapshot
      if (unsynced && !sameFinance(remote, unsynced)) {
        if (!savedPending?.hasBase || !sameFinance(normalizeFinance(remote), normalizeFinance(savedPending.base))) throw new Error(FINANCE_CONFLICT)
        latest = await writeFinance(userId, unsynced, snapshot)
      }
      if (useServer && !remote) throw new Error('No server copy is available. Your local records are preserved.')
      let finData = unsynced ?? remote ?? local ?? { ...EMPTY }
      session.remote = latest
      if (!remote && !unsynced && local) {
        session.remote = await writeFinance(userId, local, null)
      }
      finData = normalizeFinance(finData)
      const { data: final, changed } = applyRecurring(finData, format(new Date(), 'yyyy-MM-dd'))
      if (changed) {
        session.remote = await writeFinance(userId, final, session.remote)
      }
      if (token !== generation.current) return
      pending.current = null
      clearFinancePending(userId, useServer ? savedPending?.data ?? final : unsynced ?? final)
      localStorage.setItem(`finance_synced_${userId}`, JSON.stringify(session.remote?.data ?? null))
      saveFinanceData(userId, final)
      session.ready = true
      current.current = final
      setData(final)
    } catch (e) {
      if (token === generation.current) setError(e && typeof e === 'object' && 'message' in e ? String(e.message) : 'Could not load Finance. Please retry.')
    } finally { if (token === generation.current) setLoading(false) }
  }, [userId])

  useEffect(() => {
    sync.current = { userId, remote: null, ready: false }
    try {
      const savedPending = userId ? localStorage.getItem(`finance_pending_${userId}`) : null
      pending.current = decodeFinancePending(savedPending)?.data ?? null
    } catch { pending.current = null }
    current.current = userId ? loadFinanceData(userId) : { ...EMPTY }
    setData(current.current)
    void load()
    const onStorage = (event: StorageEvent) => { if (event.key === `finance_${userId}`) void load() }
    const onOnline = () => { void load() }
    const channel = userId ? supabase.channel(`finance:${userId}`).on('postgres_changes', {event:'*',schema:'public',table:'user_kv',filter:`user_id=eq.${userId}`}, payload => {
      const row = payload.new as {key?:string;data?:FinanceData}
      if (row.key === 'finance' && !pending.current && JSON.stringify(row.data) !== JSON.stringify(current.current)) void load()
    }).subscribe() : null
    window.addEventListener('storage', onStorage)
    window.addEventListener('online', onOnline)
    window.addEventListener('focus', onOnline)
    return () => { ++generation.current; if(channel)void supabase.removeChannel(channel); window.removeEventListener('storage', onStorage); window.removeEventListener('online', onOnline); window.removeEventListener('focus', onOnline) }
  }, [load, userId])

  const persist = useCallback((next: FinanceData) => {
    const session = sync.current
    if (!userId || loading || !session.ready || session.userId !== userId) return
    try {
      backupFinance(userId, 'before_edit', localStorage.getItem(`finance_${userId}`))
      saveFinancePending(userId, next, session.remote?.data ?? null)
      saveFinanceData(userId, next)
    } catch {
      session.ready = false
      setError('This browser could not save your finance changes. Free up storage and retry before entering more expenses.')
      return
    }
    ++generation.current // A stale load must never overwrite an edit.
    current.current = next
    setData(next)
    pending.current = next
    writeQueue.current = writeQueue.current.catch(() => {}).then(async () => {
      if (!session.ready) throw new Error(FINANCE_CONFLICT)
      const stored = decodeFinancePending(localStorage.getItem(`finance_pending_${userId}`))
      if (pending.current === next && stored && sameFinance(stored.data, next)) {
        // Advance this edit's own base after earlier saves in this tab finish.
        saveFinancePending(userId, next, session.remote?.data ?? null)
      }
      session.remote = await writeFinance(userId, next, session.remote)
      localStorage.setItem(`finance_synced_${userId}`, JSON.stringify(next))
      if (sync.current !== session) return
      if (pending.current === next) {
        pending.current = null
        clearFinancePending(userId, next)
      }
      setError(null)
    }).catch(e => {
      session.ready = false
      if (sync.current === session) setError(e && typeof e === 'object' && 'message' in e ? String(e.message) : 'Finance changes are saved locally but could not sync. Retry when online.')
    })
  }, [userId, loading])

  return {
    loading, error, reload: () => load(),
    conflict: error === FINANCE_CONFLICT,
    useServerCopy: () => load(true),
    downloadBackup: () => { if (userId) downloadFinanceBackup(userId) },
    data,
    transactions: data.transactions,
    goals: data.goals,
    recurring: data.recurring,
    buckets: data.buckets ?? [],
    incomeCategories: data.incomeCategories ?? DEFAULT_INCOME_CATEGORIES,
    expenseCategories: data.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES,
    startingBalance: data.startingBalance,
    startingBalanceDate: data.startingBalanceDate,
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
