import { supabase } from './supabase'
import type { FinanceData } from '@/services/financeService'

export const FINANCE_CONFLICT = 'Changes from another device conflict with this browser’s saved copy. Both copies have been preserved. Download a backup before choosing which copy to use.'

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
