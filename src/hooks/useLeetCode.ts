import { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultState, generateSession, logProblem,
  type LCState, type LCSession, type Confidence,
} from '@/services/leetcodeService'

function storageKey(userId: string): string {
  return `lc_state_${userId}`
}

function readState(userId: string): LCState {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? (JSON.parse(raw) as LCState) : getDefaultState()
  } catch {
    return getDefaultState()
  }
}

export function useLeetCode() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<LCState>(() =>
    user ? readState(user.id) : getDefaultState()
  )

  const persist = useCallback((next: LCState) => {
    if (user) localStorage.setItem(storageKey(user.id), JSON.stringify(next))
    setStateInternal(next)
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
