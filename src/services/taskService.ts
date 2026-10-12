import { supabase } from '@/lib/supabase'
import { decodeTask, encodeTask } from '@/utils/taskMetadata'
import type { Task } from '@/types'

export const taskService = {
  async getAll(userId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('position', { ascending: true })
    if (error) throw error
    return (data ?? []).map(decodeTask)
  },

  async create(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .insert(encodeTask(task))
      .select()
      .single()
    if (error) throw error
    return decodeTask(data)
  },

  async update(id: string, updates: Partial<Task>): Promise<Task> {
    let patch = { ...updates }
    const metadataKeys = ['category', 'class_id', 'start_date', 'duration', 'recurrence_pattern'] as const
    if (metadataKeys.some(key => key in updates)) {
      const { data: current, error: readError } = await supabase.from('tasks').select('*').eq('id', id).single()
      if (readError) throw readError
      const merged = encodeTask({ ...decodeTask(current), ...updates })
      patch.recurrence_pattern = merged.recurrence_pattern
      delete patch.category; delete patch.class_id; delete patch.start_date; delete patch.duration
    }
    const { data, error } = await supabase
      .from('tasks')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return decodeTask(data)
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) throw error
  },

  async complete(id: string): Promise<Task> {
    return taskService.update(id, {
      status: 'done',
      completed_at: new Date().toISOString(),
    })
  },

  async reorder(tasks: { id: string; position: number }[]): Promise<void> {
    const updates = tasks.map(({ id, position }) =>
      supabase.from('tasks').update({ position }).eq('id', id)
    )
    const results = await Promise.all(updates)
    const failed = results.find(result => result.error)
    if (failed?.error) throw failed.error
  },
}
