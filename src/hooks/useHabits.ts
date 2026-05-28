import { useState, useEffect, useCallback } from 'react'
import { habitService } from '@/services/habitService'
import { useAuth } from '@/context/AuthContext'
import type { Habit } from '@/types'
import { todayISO } from '@/utils/dates'

export const useHabits = () => {
  const { user } = useAuth()
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const data = await habitService.getAll(user.id)
      setHabits(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load habits')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { load() }, [load])

  const createHabit = async (habit: Omit<Habit, 'id' | 'created_at' | 'updated_at' | 'streak' | 'longest_streak' | 'logs'>) => {
    if (!user) return
    const newHabit = await habitService.create({ ...habit, user_id: user.id })
    setHabits(prev => [...prev, newHabit])
    return newHabit
  }

  const updateHabit = async (id: string, updates: Partial<Habit>) => {
    const updated = await habitService.update(id, updates)
    setHabits(prev => prev.map(h => h.id === id ? { ...h, ...updated } : h))
  }

  const deleteHabit = async (id: string) => {
    await habitService.delete(id)
    setHabits(prev => prev.filter(h => h.id !== id))
  }

  const toggleToday = async (habitId: string) => {
    if (!user) return
    const today = todayISO()
    const habit = habits.find(h => h.id === habitId)
    if (!habit) return

    const isCompleted = habit.logs?.some(l => l.completed_date === today)

    if (isCompleted) {
      await habitService.unlogToday(habitId, user.id)
      setHabits(prev => prev.map(h =>
        h.id === habitId
          ? {
              ...h,
              streak: Math.max(0, (h.streak ?? 0) - 1),
              logs: h.logs?.filter(l => l.completed_date !== today),
            }
          : h
      ))
    } else {
      const log = await habitService.logToday(habitId, user.id)
      setHabits(prev => prev.map(h =>
        h.id === habitId
          ? {
              ...h,
              streak: (h.streak ?? 0) + 1,
              logs: [...(h.logs ?? []), log],
            }
          : h
      ))
    }
    await load()
  }

  const toggleDate = async (habitId: string, date: string) => {
    if (!user) return
    const habit = habits.find(h => h.id === habitId)
    if (!habit) return
    const isCompleted = habit.logs?.some(l => l.completed_date === date)
    if (isCompleted) {
      await habitService.unlogDate(habitId, user.id, date)
      setHabits(prev => prev.map(h =>
        h.id === habitId ? { ...h, logs: h.logs?.filter(l => l.completed_date !== date) } : h
      ))
    } else {
      const log = await habitService.logDate(habitId, user.id, date)
      setHabits(prev => prev.map(h =>
        h.id === habitId ? { ...h, logs: [...(h.logs ?? []), log] } : h
      ))
    }
    await load()
  }

  const isCompletedOnDate = (habitId: string, date: string): boolean => {
    const habit = habits.find(h => h.id === habitId)
    return habit?.logs?.some(l => l.completed_date === date) ?? false
  }

  const isCompletedToday = (habitId: string): boolean => {
    const habit = habits.find(h => h.id === habitId)
    if (!habit) return false
    const today = todayISO()
    return habit.logs?.some(l => l.completed_date === today) ?? false
  }

  const consistencyScore = habits.length > 0
    ? Math.round((habits.filter(h => isCompletedToday(h.id)).length / habits.length) * 100)
    : 0

  return {
    habits,
    loading,
    error,
    reload: load,
    createHabit,
    updateHabit,
    deleteHabit,
    toggleToday,
    toggleDate,
    isCompletedToday,
    isCompletedOnDate,
    consistencyScore,
  }
}
