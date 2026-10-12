import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '@/lib/supabase'
import { kvGet, kvSet } from '@/lib/userKV'
import { DEFAULT_CLASSES } from '@/utils/taskMetadata'
import type { AcademicClass } from '@/types'

const ClassesContext = createContext<{
  classes: AcademicClass[]; loading: boolean; error: string | null
  reload: () => Promise<void>
  save: (classes: AcademicClass[]) => Promise<void>
} | null>(null)
export function ClassesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [classes, setClasses] = useState(DEFAULT_CLASSES)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const revision = useRef(0)
  const userId = user?.id
  const load = useCallback(async () => {
    const token = ++revision.current
    setLoading(true)
    setError(null)
    if (!userId) { setLoading(false); return }
    try {
      const value = await kvGet(userId, 'academic_classes', DEFAULT_CLASSES, true)
      if (token === revision.current) setClasses(value)
    } catch { if (token === revision.current) setError('Could not load classes. Please retry.') }
    finally { if (token === revision.current) setLoading(false) }
  }, [userId])
  useEffect(() => {
    setClasses(DEFAULT_CLASSES)
    void load()
    if (!userId) return
    const channel = supabase.channel(`classes:${userId}`).on('postgres_changes', {event:'*',schema:'public',table:'user_kv',filter:`user_id=eq.${userId}`}, payload => {
      const row = payload.new as {key?:string;data?:AcademicClass[]}
      if(row.key === 'academic_classes' && Array.isArray(row.data)) setClasses(row.data)
    }).subscribe()
    return () => { ++revision.current;void supabase.removeChannel(channel) }
  }, [userId, load])
  const save = async (next: AcademicClass[]) => {
    if (!userId || loading || error) throw new Error('Classes are not ready. Please retry loading classes.')
    await kvSet(userId, 'academic_classes', next, true)
    setClasses(next)
  }
  return <ClassesContext.Provider value={{ classes, loading, error, save, reload: load }}>{children}</ClassesContext.Provider>
}
export function useClasses() {
  const value = useContext(ClassesContext)
  if (!value) throw new Error('ClassesProvider is missing')
  return value
}
