import { supabase } from './supabase'
import type { FinanceData } from '@/services/financeService'

export const FINANCE_CONFLICT = 'Changes from another device could not be combined with this browser’s copy. Both copies are preserved — download a backup before choosing which copy to use.'

// Compare JSON values without depending on property order (jsonb reorders keys).
export function sameFinance(a: unknown, b: unknown): boolean {
  const canonical = (value: unknown): string => {
    if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
    if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`
    return JSON.stringify(value) ?? 'null'
  }
  return canonical(a) === canonical(b)
}

export function backupFinance(userId: string, source: string, value: unknown): void {
  if (value == null) return
  const raw = typeof value === 'string' ? value : JSON.stringify(value)
  const prefix = `finance_backup_${userId}_`
  const snapshots: { key: string; raw: string }[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(prefix)) continue
    const saved = localStorage.getItem(key) ?? ''
    if (saved === raw) return
    snapshots.push({ key, raw: saved })
  }
  // Retain a rolling history without exhausting mobile browser storage.
  snapshots.sort((a, b) => a.key.localeCompare(b.key))
  const timestamp = Math.max(Date.now(), ...snapshots.map(entry => Number(entry.key.slice(prefix.length).split('_')[0]) + 1 || 0))
  let bytes = snapshots.reduce((total, entry) => total + entry.raw.length * 2, 0)
  while (snapshots.length && (snapshots.length >= 20 || bytes + raw.length * 2 > 2 * 1024 * 1024)) {
    const oldest = snapshots.shift()!
    localStorage.removeItem(oldest.key)
    bytes -= oldest.raw.length * 2
  }
  localStorage.setItem(`${prefix}${timestamp}_${source}_${crypto.randomUUID()}`, raw)
}

export interface FinanceSnapshot { data: FinanceData; updated_at: string }

export async function readFinance(userId: string): Promise<FinanceSnapshot | null> {
  const { data, error } = await supabase.from('user_kv').select('data,updated_at')
    .eq('user_id', userId).eq('key', 'finance').maybeSingle()
  if (error) throw error
  return data as FinanceSnapshot | null
}

// Keep the full finance document in the request body, never in a URL filter.
// Match the version read from the server so concurrent devices cannot overwrite it.
export async function writeFinance(userId: string, next: FinanceData, expected: FinanceSnapshot | null): Promise<FinanceSnapshot> {
  const previousTime = expected ? Date.parse(expected.updated_at) : 0
  const updated_at = new Date(Math.max(Date.now(), previousTime + 1)).toISOString()
  const row = { user_id: userId, key: 'finance', data: next, updated_at }
  const query = expected === null
    ? supabase.from('user_kv').upsert(row, { onConflict: 'user_id,key', ignoreDuplicates: true })
    : supabase.from('user_kv').update(row).eq('user_id', userId).eq('key', 'finance').eq('updated_at', expected.updated_at)
  const { data, error } = await query.select('data,updated_at')
  if (error) throw error
  if (!data?.length) throw new Error(FINANCE_CONFLICT)
  return data[0] as FinanceSnapshot
}

// ── Three-way merge ───────────────────────────────────────────────────────────
// Two devices editing the same document used to deadlock the whole Finance
// section: the stale write was rejected and every later edit was refused.
// Instead, replay this device's changes on top of the server copy. base is the
// last document both copies agreed on, so a record missing from one side can be
// told apart from a record that side never saw.

function pick<T>(base: T | undefined, mine: T, theirs: T): T {
  // An untouched field defers to the other device; our own edit wins.
  return base !== undefined && sameFinance(mine, base) ? theirs : mine
}

function mergeList<T>(
  base: T[] | undefined,
  mine: T[],
  theirs: T[],
  keyOf: (item: T) => string,
  mergeItem?: (base: T | undefined, mine: T, theirs: T) => T,
): T[] {
  const index = (list: T[] | undefined) => new Map((list ?? []).map(item => [keyOf(item), item]))
  const baseMap = index(base), mineMap = index(mine), theirMap = index(theirs)
  const keep = (key: string): T | null => {
    const b = baseMap.get(key), m = mineMap.get(key), t = theirMap.get(key)
    if (m && t) return mergeItem ? mergeItem(b, m, t) : pick(b, m, t)
    // Only one side still has it. A deletion sticks unless the other side
    // edited the record, and a record the base never had is simply new.
    if (m) return !b || !sameFinance(m, b) ? m : null
    if (t) return !b || !sameFinance(t, b) ? t : null
    return null
  }
  const merged: T[] = []
  for (const item of mine) { const kept = keep(keyOf(item)); if (kept) merged.push(kept) }
  for (const item of theirs) {
    const key = keyOf(item)
    if (mineMap.has(key)) continue
    const kept = keep(key)
    if (kept) merged.push(kept)
  }
  return merged
}

function mergeRecord(
  base: Record<string, number> | undefined,
  mine: Record<string, number>,
  theirs: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = {}
  for (const key of new Set([...Object.keys(mine ?? {}), ...Object.keys(theirs ?? {})])) {
    const b = base?.[key], m = mine?.[key], t = theirs?.[key]
    if (m !== undefined && t !== undefined) merged[key] = pick(b, m, t)
    else if (m !== undefined) { if (b === undefined || m !== b) merged[key] = m }
    else if (t !== undefined) { if (b === undefined || t !== b) merged[key] = t }
  }
  return merged
}

export function mergeFinance(base: FinanceData | null, mine: FinanceData, theirs: FinanceData): FinanceData {
  const deletedRecurring = [...new Set([...(mine.deletedRecurring ?? []), ...(theirs.deletedRecurring ?? [])])]
  const removed = new Set(deletedRecurring)
  return {
    ...theirs, ...mine,
    transactions: mergeList(base?.transactions, mine.transactions ?? [], theirs.transactions ?? [], t => t.id),
    goals: mergeList(base?.goals, mine.goals ?? [], theirs.goals ?? [], g => g.id),
    // appliedMonths is a ledger of what already ran; losing a month would
    // duplicate that month's transaction on the next load.
    recurring: mergeList(base?.recurring, mine.recurring ?? [], theirs.recurring ?? [], r => r.id, (b, m, t) => ({
      ...pick(b, m, t),
      appliedMonths: [...new Set([...(m.appliedMonths ?? []), ...(t.appliedMonths ?? [])])].sort(),
    })).filter(r => !removed.has(r.id)),
    deletedRecurring,
    buckets: mergeList(base?.buckets, mine.buckets ?? [], theirs.buckets ?? [], b => b.id, (b, m, t) => ({
      ...pick(b, m, t),
      items: mergeList(b?.items, m.items ?? [], t.items ?? [], i => i.id),
    })),
    incomeCategories: mergeList(base?.incomeCategories, mine.incomeCategories ?? [], theirs.incomeCategories ?? [], c => c.value),
    expenseCategories: mergeList(base?.expenseCategories, mine.expenseCategories ?? [], theirs.expenseCategories ?? [], c => c.value),
    startingBalance: pick(base?.startingBalance, mine.startingBalance, theirs.startingBalance),
    startingBalanceDate: pick(base?.startingBalanceDate, mine.startingBalanceDate, theirs.startingBalanceDate),
    monthlyIncome: pick(base?.monthlyIncome, mine.monthlyIncome, theirs.monthlyIncome),
    budgets: mergeRecord(base?.budgets, mine.budgets ?? {}, theirs.budgets ?? {}),
    yearBalances: mergeRecord(base?.yearBalances, mine.yearBalances ?? {}, theirs.yearBalances ?? {}),
  }
}

export interface FinancePush { snapshot: FinanceSnapshot; merged: boolean }

// Write next to the server, combining it with whatever another device wrote in
// the meantime. Returns the document the server now holds, which may include
// records this device had not seen yet.
export async function pushFinance(
  userId: string,
  next: FinanceData,
  base: FinanceData | null,
  expected: FinanceSnapshot | null,
  attempts = 4,
): Promise<FinancePush> {
  let data = next, from = base, version = expected, merged = false
  for (let attempt = 0; ; attempt++) {
    try {
      return { snapshot: await writeFinance(userId, data, version), merged }
    } catch (e) {
      const stale = e instanceof Error && e.message === FINANCE_CONFLICT
      if (!stale || attempt >= attempts - 1) throw e
      const remote = await readFinance(userId)
      // The row was deleted outright; re-create it from this device's copy.
      if (!remote) { version = null; continue }
      backupFinance(userId, 'server', remote.data)
      data = mergeFinance(from, data, remote.data)
      from = remote.data
      version = remote
      merged = true
    }
  }
}

export function downloadFinanceBackup(userId: string): void {
  const records: Record<string, unknown> = {}
  const prefixes = [`finance_${userId}`, `finance_pending_${userId}`, `finance_backup_${userId}_`, `finance_synced_${userId}`]
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key || !prefixes.some(prefix => key === prefix || (prefix.endsWith('_') && key.startsWith(prefix)))) continue
    const raw = localStorage.getItem(key)
    try { records[key] = raw ? JSON.parse(raw) : null } catch { records[key] = raw }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `finance-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function decodeFinancePending(raw: string | null): { data: FinanceData; base: FinanceData | null; hasBase: boolean } | null {
  if (!raw) return null
  const value = JSON.parse(raw)
  if (value?.version === 1 && value.data) return { data: value.data, base: value.base ?? null, hasBase: 'base' in value }
  // Legacy pending documents have no trusted version to compare against.
  return { data: value, base: null, hasBase: false }
}

export function saveFinancePending(userId: string, data: FinanceData, base: FinanceData | null): void {
  localStorage.setItem(`finance_pending_${userId}`, JSON.stringify({ version: 1, data, base }))
}

export function clearFinancePending(userId: string, saved: FinanceData): void {
  const key = `finance_pending_${userId}`
  const pending = decodeFinancePending(localStorage.getItem(key))
  // Another tab may have queued a newer edit using this shared storage key.
  if (pending && sameFinance(pending.data, saved)) localStorage.removeItem(key)
}
