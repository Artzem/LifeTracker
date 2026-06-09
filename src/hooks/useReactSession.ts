import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  getDefaultState, generateSession, logTopicComplete, advanceCssReview, migrateState,
  type ReactState, type ReactSession, type Confidence,
} from '@/services/reactSessionService'
import { kvGet, kvSet } from '@/lib/userKV'

const LS_KEY = (userId: string) => `react_session_${userId}`

function readLS(userId: string): ReactState {
  try {
    const raw = localStorage.getItem(LS_KEY(userId))
    const parsed = raw ? (JSON.parse(raw) as ReactState) : null
    return parsed ? migrateState(parsed) : getDefaultState()
  } catch {
    return getDefaultState()
  }
}

export function useReactSession() {
  const { user } = useAuth()

  const [state, setStateInternal] = useState<ReactState>(() =>
    user ? readLS(user.id) : getDefaultState()
  )

  useEffect(() => {
    if (!user) return
    async function load() {
      const saved = await kvGet<ReactState | null>(user!.id, 'react_session', null)
      if (saved) {
        const migrated = migrateState(saved)
        localStorage.setItem(LS_KEY(user!.id), JSON.stringify(migrated))
        setStateInternal(migrated)
        // Persist migrated state back if it changed
        if (migrated !== saved) {
          kvSet(user!.id, 'react_session', migrated)
        }
      } else {
        const legacy = readLS(user!.id)
        await kvSet(user!.id, 'react_session', legacy)
        setStateInternal(legacy)
      }
    }
    load()
  }, [user])

  const persist = useCallback((next: ReactState) => {
    setStateInternal(next)
    if (user) {
      localStorage.setItem(LS_KEY(user.id), JSON.stringify(next))
      kvSet(user.id, 'react_session', next)
    }
  }, [user])

  const getSession = useCallback((date: Date): ReactSession => {
    return generateSession(state, format(date, 'yyyy-MM-dd'))
  }, [state])

  const completeCurrentTopic = useCallback((confidence: Confidence, date: Date) => {
    const today = format(date, 'yyyy-MM-dd')
    persist(logTopicComplete(state, state.topicIdx, confidence, today))
  }, [state, persist])

  // Advances to the next CSS review topic (confidence is noted but scheduling is sequential)
  const completeReview = useCallback((_cssIdx: number, _confidence: Confidence, _date: Date) => {
    persist(advanceCssReview(state))
  }, [state, persist])

  const resetProgress = useCallback(() => persist(getDefaultState()), [persist])

  return { state, getSession, completeCurrentTopic, completeReview, resetProgress }
}
