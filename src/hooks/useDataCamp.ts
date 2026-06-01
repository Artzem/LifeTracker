import { useState, useCallback } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultDCState, generateDCSession, toggleExercise, completeDay,
  type DCState, type DCSession,
} from '@/services/dataCampService'

function storageKey(userId: string): string {
  return `datacamp_${userId}`
}

function readState(userId: string): DCState {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? (JSON.parse(raw) as DCState) : getDefaultDCState()
  } catch {
    return getDefaultDCState()
  }
}

export function useDataCamp() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<DCState>(() =>
    user ? readState(user.id) : getDefaultDCState()
  )

  const persist = useCallback((next: DCState) => {
    if (user) localStorage.setItem(storageKey(user.id), JSON.stringify(next))
    setStateInternal(next)
  }, [user])

  const getSession = useCallback((): DCSession => generateDCSession(state), [state])

  const toggleEx = useCallback((exerciseId: string) => {
    persist(toggleExercise(state, exerciseId))
  }, [state, persist])

  const completeDayFn = useCallback((dayNum: number, date: Date) => {
    persist(completeDay(state, dayNum, format(date, 'yyyy-MM-dd')))
  }, [state, persist])

  const resetProgress = useCallback(() => persist(getDefaultDCState()), [persist])

  return { getSession, toggleExercise: toggleEx, completeDay: completeDayFn, resetProgress }
}
