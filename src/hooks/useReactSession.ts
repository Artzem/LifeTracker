import { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultState, generateSession, logTopicComplete, logReviewOnly,
  type ReactState, type ReactSession, type Confidence,
} from '@/services/reactSessionService'

function storageKey(userId: string): string {
  return `react_session_${userId}`
}

function readState(userId: string): ReactState {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? (JSON.parse(raw) as ReactState) : getDefaultState()
  } catch {
    return getDefaultState()
  }
}

export function useReactSession() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<ReactState>(() =>
    user ? readState(user.id) : getDefaultState()
  )

  const persist = useCallback((next: ReactState) => {
    if (user) localStorage.setItem(storageKey(user.id), JSON.stringify(next))
    setStateInternal(next)
  }, [user])

  const getSession = useCallback((date: Date): ReactSession => {
    return generateSession(state, format(date, 'yyyy-MM-dd'))
  }, [state])

  const completeCurrentTopic = useCallback((confidence: Confidence, date: Date) => {
    const today = format(date, 'yyyy-MM-dd')
    persist(logTopicComplete(state, state.topicIdx, confidence, today))
  }, [state, persist])

  const completeReview = useCallback((topicIdx: number, confidence: Confidence, date: Date) => {
    const today = format(date, 'yyyy-MM-dd')
    persist(logReviewOnly(state, topicIdx, confidence, today))
  }, [state, persist])

  const resetProgress = useCallback(() => persist(getDefaultState()), [persist])

  return { state, getSession, completeCurrentTopic, completeReview, resetProgress }
}
