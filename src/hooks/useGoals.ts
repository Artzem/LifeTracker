import { useState, useEffect, useCallback } from 'react'
import { goalService } from '@/services/goalService'
import { useAuth } from '@/context/AuthContext'
import type { Goal, Milestone } from '@/types'

export const useGoals = () => {
  const { user } = useAuth()
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const data = await goalService.getAll(user.id)
      setGoals(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load goals')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { load() }, [load])

  const createGoal = async (goal: Omit<Goal, 'id' | 'created_at' | 'updated_at' | 'milestones'>) => {
    if (!user) return
    const newGoal = await goalService.create({ ...goal, user_id: user.id })
    setGoals(prev => [...prev, newGoal])
    return newGoal
  }

  const updateGoal = async (id: string, updates: Partial<Goal>) => {
    const updated = await goalService.update(id, updates)
    setGoals(prev => prev.map(g => g.id === id ? { ...g, ...updated } : g))
  }

  const deleteGoal = async (id: string) => {
    await goalService.delete(id)
    setGoals(prev => prev.filter(g => g.id !== id))
  }

  const createMilestone = async (goalId: string, title: string, dueDate?: string) => {
    if (!user) return
    const goal = goals.find(g => g.id === goalId)
    const position = goal?.milestones?.length ?? 0
    const milestone = await goalService.createMilestone({
      goal_id: goalId,
      user_id: user.id,
      title,
      is_completed: false,
      due_date: dueDate ?? null,
      position,
    })
    const progress = await goalService.recalculateProgress(goalId)
    setGoals(prev => prev.map(g =>
      g.id === goalId
        ? { ...g, progress, milestones: [...(g.milestones ?? []), milestone] }
        : g
    ))
    return milestone
  }

  const toggleMilestone = async (goalId: string, milestoneId: string) => {
    const goal = goals.find(g => g.id === goalId)
    const milestone = goal?.milestones?.find(m => m.id === milestoneId)
    if (!milestone) return

    const updated = await goalService.updateMilestone(milestoneId, {
      is_completed: !milestone.is_completed,
    })
    const progress = await goalService.recalculateProgress(goalId)

    setGoals(prev => prev.map(g =>
      g.id === goalId
        ? {
            ...g,
            progress,
            milestones: g.milestones?.map(m => m.id === milestoneId ? updated : m),
          }
        : g
    ))
  }

  const deleteMilestone = async (goalId: string, milestoneId: string) => {
    await goalService.deleteMilestone(milestoneId)
    const progress = await goalService.recalculateProgress(goalId)
    setGoals(prev => prev.map(g =>
      g.id === goalId
        ? {
            ...g,
            progress,
            milestones: g.milestones?.filter(m => m.id !== milestoneId),
          }
        : g
    ))
  }

  const activeGoals = goals.filter(g => g.status === 'active')
  const completedGoals = goals.filter(g => g.status === 'completed')

  return {
    goals,
    activeGoals,
    completedGoals,
    loading,
    error,
    reload: load,
    createGoal,
    updateGoal,
    deleteGoal,
    createMilestone,
    toggleMilestone,
    deleteMilestone,
  }
}
