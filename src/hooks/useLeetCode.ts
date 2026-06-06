import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultState, generateSession, logProblem,
  type LCState, type LCSession, type Confidence,
} from '@/services/leetcodeService'
import { kvGet, kvSet } from '@/lib/userKV'

const LS_KEY = (userId: string) => `lc_state_${userId}`

function readLS(userId: string): LCState {
  try {
    const raw = localStorage.getItem(LS_KEY(userId))
    return raw ? (JSON.parse(raw) as LCState) : getDefaultState()
  } catch {
    return getDefaultState()
  }
}

export function useLeetCode() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<LCState>(() =>
    user ? readLS(user.id) : getDefaultState()
  )

  useEffect(() => {
    if (!user) return
    async function load() {
      const saved = await kvGet<LCState | null>(user!.id, 'lc_state', null)
      if (saved) {
        localStorage.setItem(LS_KEY(user!.id), JSON.stringify(saved))
        setStateInternal(saved)
      } else {
        // Migrate from localStorage
        const legacy = readLS(user!.id)
        await kvSet(user!.id, 'lc_state', legacy)
        setStateInternal(legacy)
      }
    }
    load()
  }, [user])

  const persist = useCallback((next: LCState) => {
    setStateInternal(next)
    if (user) {
      localStorage.setItem(LS_KEY(user.id), JSON.stringify(next))
      kvSet(user.id, 'lc_state', next)
    }
  }, [user])

  const getSession = useCallback((date: Date): LCSession => {
    const today = format(date, 'yyyy-MM-dd')
    return generateSession(state, today)
  }, [state])

  const logNewProblem = useCallback((problemId: string, confidence: Confidence, date: Date) => {
    const today = format(date, 'yyyy-MM-dd')
    persist(logProblem(state, problemId, confidence, today, true))
  }, [state, persist])

  const logReviewProblem = useCallback((problemId: string, confidence: Confidence, date: Date) => {
    const today = format(date, 'yyyy-MM-dd')
    persist(logProblem(state, problemId, confidence, today, false))
  }, [state, persist])

  const resetProgress = useCallback(() => {
    persist(getDefaultState())
  }, [persist])

  return { state, getSession, logNewProblem, logReviewProblem, resetProgress }
}
