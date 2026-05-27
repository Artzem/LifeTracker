import { supabase } from '@/lib/supabase'
import type { Goal, Milestone } from '@/types'

export const goalService = {
  async getAll(userId: string): Promise<Goal[]> {
    const { data: goals, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .order('position', { ascending: true })
    if (error) throw error

    const { data: milestones } = await supabase
      .from('milestones')
      .select('*')
      .eq('user_id', userId)
      .order('position', { ascending: true })

    return (goals ?? []).map(goal => ({
      ...goal,
      milestones: (milestones ?? []).filter(m => m.goal_id === goal.id),
    }))
  },

  async create(goal: Omit<Goal, 'id' | 'created_at' | 'updated_at' | 'milestones'>): Promise<Goal> {
    const { data, error } = await supabase
      .from('goals')
      .insert(goal)
      .select()
      .single()
    if (error) throw error
    return { ...data, milestones: [] }
  },

  async update(id: string, updates: Partial<Goal>): Promise<Goal> {
    const { data, error } = await supabase
      .from('goals')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('goals').delete().eq('id', id)
    if (error) throw error
  },

  async createMilestone(milestone: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>): Promise<Milestone> {
    const { data, error } = await supabase
      .from('milestones')
      .insert(milestone)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async updateMilestone(id: string, updates: Partial<Milestone>): Promise<Milestone> {
    const { data, error } = await supabase
      .from('milestones')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async deleteMilestone(id: string): Promise<void> {
    const { error } = await supabase.from('milestones').delete().eq('id', id)
    if (error) throw error
  },

  async recalculateProgress(goalId: string): Promise<number> {
    const { data: milestones } = await supabase
      .from('milestones')
      .select('is_completed')
      .eq('goal_id', goalId)

    if (!milestones || milestones.length === 0) return 0

    const completed = milestones.filter(m => m.is_completed).length
    const progress = Math.round((completed / milestones.length) * 100)

    await supabase.from('goals').update({ progress }).eq('id', goalId)
    return progress
  },
}
