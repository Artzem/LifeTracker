import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultDCState, generateDCSession, toggleExercise, completeDay,
  type DCState, type DCSession,
} from '@/services/dataCampService'
import { kvGet, kvSet } from '@/lib/userKV'

const LS_KEY = (userId: string) => `datacamp_${userId}`

function readLS(userId: string): DCState {
  try {
    const raw = localStorage.getItem(LS_KEY(userId))
    return raw ? (JSON.parse(raw) as DCState) : getDefaultDCState()
  } catch {
    return getDefaultDCState()
  }
}

export function useDataCamp() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<DCState>(() =>
    user ? readLS(user.id) : getDefaultDCState()
  )

  useEffect(() => {
    if (!user) return
    async function load() {
      const saved = await kvGet<DCState | null>(user!.id, 'datacamp', null)
      if (saved) {
        localStorage.setItem(LS_KEY(user!.id), JSON.stringify(saved))
        setStateInternal(saved)
      } else {
        const legacy = readLS(user!.id)
        await kvSet(user!.id, 'datacamp', legacy)
        setStateInternal(legacy)
      }
    }
    load()
  }, [user])

  const persist = useCallback((next: DCState) => {
    setStateInternal(next)
    if (user) {
      localStorage.setItem(LS_KEY(user.id), JSON.stringify(next))
      kvSet(user.id, 'datacamp', next)
    }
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
