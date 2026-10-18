import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from '@/lib/supabase'
import { kvGet, kvSet } from '@/lib/userKV'
import { DEFAULT_CLASSES, discoverClasses } from '@/utils/taskMetadata'
import { useTasksOptional } from '@/hooks/useTasks'
import type { AcademicClass, Task } from '@/types'

const NO_TASKS: Task[] = []

const ClassesContext = createContext<{
  // Everything the user has: the saved list plus classes named in task titles.
  classes: AcademicClass[]
  saved: AcademicClass[]
  discovered: AcademicClass[]
  loading: boolean; error: string | null
  reload: () => Promise<void>
  save: (classes: AcademicClass[]) => Promise<void>
} | null>(null)
export function ClassesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [saved, setSaved] = useState(DEFAULT_CLASSES)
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
      if (token === revision.current) setSaved(value)
    } catch { if (token === revision.current) setError('Could not load classes. Please retry.') }
    finally { if (token === revision.current) setLoading(false) }
  }, [userId])
  useEffect(() => {
    setSaved(DEFAULT_CLASSES)
    void load()
    if (!userId) return
    const channel = supabase.channel(`classes:${userId}`).on('postgres_changes', {event:'*',schema:'public',table:'user_kv',filter:`user_id=eq.${userId}`}, payload => {
      const row = payload.new as {key?:string;data?:AcademicClass[]}
      if(row.key === 'academic_classes' && Array.isArray(row.data)) setSaved(row.data)
    }).subscribe()
    return () => { ++revision.current;void supabase.removeChannel(channel) }
  }, [userId, load])
  const tasks = useTasksOptional()?.tasks ?? NO_TASKS
  const discovered = useMemo(() => discoverClasses(tasks, saved), [tasks, saved])
  const classes = useMemo(() => [...saved, ...discovered], [saved, discovered])
  // Saving a discovered class is what makes it permanent, so the marker never
  // reaches storage.
  const save = async (next: AcademicClass[]) => {
    if (!userId || loading || error) throw new Error('Classes are not ready. Please retry loading classes.')
    const list = next.map(({ discovered: _inferred, ...item }) => item)
    await kvSet(userId, 'academic_classes', list, true)
    setSaved(list)
  }
  return <ClassesContext.Provider value={{ classes, saved, discovered, loading, error, save, reload: load }}>{children}</ClassesContext.Provider>
}
export function useClasses() {
  const value = useContext(ClassesContext)
  if (!value) throw new Error('ClassesProvider is missing')
  return value
}
