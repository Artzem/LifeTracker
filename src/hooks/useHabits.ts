import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { kvGet, kvSet } from '@/lib/userKV'
import { dayKeyIn, defaultHabits, normalizeHabits, type HabitsData } from '@/utils/habits'

const KEY = 'daily_habits'
const cacheKey = (userId: string) => `habits_${userId}`
const pendingKey = (userId: string) => `habits_pending_${userId}`

function readLocal(userId: string): { data: HabitsData | null; pending: boolean } {
  try {
    return { data: normalizeHabits(JSON.parse(localStorage.getItem(cacheKey(userId)) ?? 'null')), pending: localStorage.getItem(pendingKey(userId)) === '1' }
  } catch { return { data: null, pending: false } }
}
function writeLocal(userId: string, data: HabitsData, pending: boolean) {
  try {
    localStorage.setItem(cacheKey(userId), JSON.stringify(data))
    if (pending) localStorage.setItem(pendingKey(userId), '1')
    else localStorage.removeItem(pendingKey(userId))
  } catch { /* storage full or blocked: the server copy still holds the data */ }
}

// Every change is written to this device first, then to user_kv. A failed write
// stays pending on the device and is sent again on the next load, focus or reconnect.
export function useHabits() {
  const { user } = useAuth()
  const userId = user?.id
  const [data, setData] = useState<HabitsData>(() => (userId && readLocal(userId).data) || defaultHabits())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // False until real data is in hand, so stock defaults never overwrite a saved copy.
  const [ready, setReady] = useState(false)
  const [today, setToday] = useState(() => dayKeyIn(data.timezone))
  const latest = useRef(data)
  latest.current = data

  // Writes run one at a time and always send the newest copy, so a slow
  // earlier write can never land after a later one.
  const chain = useRef(Promise.resolve())
  const push = useCallback(() => {
    chain.current = chain.current.then(async () => {
      if (!userId) return
      const next = latest.current
      try {
        await kvSet(userId, KEY, next, true)
        // Only clear the flag if nothing newer was saved while this write was in flight.
        if (latest.current === next) writeLocal(userId, next, false)
        setError(null)
      } catch {
        setError('Could not sync habits. Changes are saved on this device and will be sent again automatically.')
      }
    })
    return chain.current
  }, [userId])

  const load = useCallback(async () => {
    if (!userId) { setLoading(false); return }
    setLoading(true)
    const local = readLocal(userId)
    try {
      const remote = normalizeHabits(await kvGet<unknown>(userId, KEY, null, true))
      // A pending local copy newer than the server wins and is sent again.
      if (local.pending && local.data && (!remote || local.data.updatedAt > remote.updatedAt)) {
        setData(local.data)
        latest.current = local.data
        await push()
      } else {
        const next = remote ?? local.data ?? defaultHabits()
        setData(next)
        latest.current = next
        writeLocal(userId, next, false)
        if (!remote) await push()
      }
      setReady(true)
    } catch {
      if (local.data) {
        setData(local.data)
        latest.current = local.data
        setReady(true)
        setError('Could not load habits from the server. Showing the copy saved on this device.')
      } else setError('Could not load habits. Please retry.')
    } finally { setLoading(false) }
  }, [userId, push])

  useEffect(() => {
    void load()
    if (!userId) return
    const channel = supabase.channel(`habits:${userId}`).on('postgres_changes', { event: '*', schema: 'public', table: 'user_kv', filter: `user_id=eq.${userId}` }, payload => {
      const row = payload.new as { key?: string; data?: unknown }
      const remote = row.key === KEY ? normalizeHabits(row.data) : null
      if (remote && remote.updatedAt > latest.current.updatedAt) { setData(remote); writeLocal(userId, remote, false) }
    }).subscribe()
    const retry = () => { if (readLocal(userId).pending) void push() }
    window.addEventListener('focus', retry)
    window.addEventListener('online', retry)
    return () => { void supabase.removeChannel(channel); window.removeEventListener('focus', retry); window.removeEventListener('online', retry) }
  }, [userId, load, push])

  // Roll over to a fresh checklist when the day changes in the user's timezone.
  useEffect(() => {
    const tick = () => setToday(dayKeyIn(data.timezone))
    tick()
    const timer = window.setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [data.timezone])

  const save = useCallback((update: (data: HabitsData) => HabitsData) => {
    if (!ready) return
    const next = update(latest.current)
    latest.current = next
    setData(next)
    if (!userId) return
    writeLocal(userId, next, true)
    void push()
  }, [userId, push, ready])

  return { data, today, loading, ready, error, save, reload: load }
}
