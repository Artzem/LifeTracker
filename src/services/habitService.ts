import { supabase } from '@/lib/supabase'
import type { Habit, HabitLog } from '@/types'
import { todayISO, getLast30Days } from '@/utils/dates'
import { format } from 'date-fns'

export const habitService = {
  async getAll(userId: string): Promise<Habit[]> {
    const { data: habits, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
    if (error) throw error

    const last30 = getLast30Days()
    const since = format(last30[0], 'yyyy-MM-dd')

    const { data: logs } = await supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('completed_date', since)

    return (habits ?? []).map(habit => ({
      ...habit,
      logs: (logs ?? []).filter(l => l.habit_id === habit.id),
    }))
  },

  async create(habit: Omit<Habit, 'id' | 'created_at' | 'updated_at' | 'streak' | 'longest_streak' | 'logs'>): Promise<Habit> {
    const { data, error } = await supabase
      .from('habits')
      .insert({ ...habit, streak: 0, longest_streak: 0 })
      .select()
      .single()
    if (error) throw error
    return { ...data, logs: [] }
  },

  async update(id: string, updates: Partial<Habit>): Promise<Habit> {
    const { data, error } = await supabase
      .from('habits')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('habits').delete().eq('id', id)
    if (error) throw error
  },

  async logDate(habitId: string, userId: string, date: string): Promise<HabitLog> {
    const { data, error } = await supabase
      .from('habit_logs')
      .insert({ habit_id: habitId, user_id: userId, completed_date: date })
      .select()
      .single()
    if (error) throw error
    await habitService.recalculateStreak(habitId, userId)
    return data
  },

  async unlogDate(habitId: string, userId: string, date: string): Promise<void> {
    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('habit_id', habitId)
      .eq('user_id', userId)
      .eq('completed_date', date)
    if (error) throw error
    await habitService.recalculateStreak(habitId, userId)
  },

  async logToday(habitId: string, userId: string): Promise<HabitLog> {
    return habitService.logDate(habitId, userId, todayISO())
  },

  async unlogToday(habitId: string, userId: string): Promise<void> {
    return habitService.unlogDate(habitId, userId, todayISO())
  },

  async recalculateStreak(habitId: string, userId: string): Promise<void> {
    const { data: logs } = await supabase
      .from('habit_logs')
      .select('completed_date')
      .eq('habit_id', habitId)
      .eq('user_id', userId)
      .order('completed_date', { ascending: false })

    if (!logs || logs.length === 0) {
      await supabase.from('habits').update({ streak: 0 }).eq('id', habitId)
      return
    }

    const dates = logs.map(l => l.completed_date).sort().reverse()
    let streak = 0
    let current = todayISO()

    for (const date of dates) {
      if (date === current) {
        streak++
        const d = new Date(current)
        d.setDate(d.getDate() - 1)
        current = format(d, 'yyyy-MM-dd')
      } else {
        break
      }
    }

    const { data: habit } = await supabase
      .from('habits')
      .select('longest_streak')
      .eq('id', habitId)
      .single()

    await supabase
      .from('habits')
      .update({
        streak,
        longest_streak: Math.max(streak, habit?.longest_streak ?? 0),
      })
      .eq('id', habitId)
  },

  async getLogsInRange(userId: string, from: string, to: string): Promise<HabitLog[]> {
    const { data, error } = await supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('completed_date', from)
      .lte('completed_date', to)
    if (error) throw error
    return data ?? []
  },
}
