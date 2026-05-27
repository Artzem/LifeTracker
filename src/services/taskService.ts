import { supabase } from '@/lib/supabase'
import type { Task } from '@/types'

export const taskService = {
  async getAll(userId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('position', { ascending: true })
    if (error) throw error
    return data ?? []
  },

  async create(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .insert(task)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async update(id: string, updates: Partial<Task>): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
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
    await Promise.all(updates)
  },
}
