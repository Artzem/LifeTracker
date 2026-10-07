import { useState, useEffect, useCallback } from 'react'
import { taskService } from '@/services/taskService'
import { useAuth } from '@/context/AuthContext'
import type { Task } from '@/types'
import { isToday, isPast, parseISO, isValid } from 'date-fns'
import { startOfWeek, endOfWeek, isWithinInterval } from 'date-fns'

export const useTasks = () => {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      setLoading(true)
      const data = await taskService.getAll(user.id)
      setTasks(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { load() }, [load])

  const createTask = async (task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => {
    const newTask = await taskService.create(task)
    setTasks(prev => [...prev, newTask])
    return newTask
  }

  const updateTask = async (id: string, updates: Partial<Task>) => {
    const updated = await taskService.update(id, updates)
    setTasks(prev => prev.map(t => t.id === id ? updated : t))
    return updated
  }

  const deleteTask = async (id: string) => {
    await taskService.delete(id)
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  const completeTask = async (id: string) => {
    const updated = await taskService.complete(id)
    setTasks(prev => prev.map(t => t.id === id ? updated : t))
  }

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id)
    if (!task) return
    const updated = task.status === 'done'
      ? await taskService.update(id, { status: 'todo', completed_at: null })
      : await taskService.complete(id)
    setTasks(prev => prev.map(t => t.id === id ? updated : t))
  }

  const clearDay = async (date: string) => {
    const toDelete = tasks.filter(t => t.due_date === date && !t.recurrence_pattern?.startsWith('template:') && !t.recurrence_pattern?.startsWith('planner:'))
    await Promise.all(toDelete.map(t => taskService.delete(t.id)))
    setTasks(prev => prev.filter(t => !(t.due_date === date && !t.recurrence_pattern?.startsWith('template:') && !t.recurrence_pattern?.startsWith('planner:'))))
  }

  const shiftSchedule = async (date: string, minutes: number) => {
    const toShift = tasks.filter(t =>
      t.due_date === date &&
      !t.recurrence_pattern?.startsWith('template:') &&
      !t.recurrence_pattern?.startsWith('planner:') &&
      t.description && /^\d{1,2}:\d{2}/.test(t.description)
    )
    const shifted = await Promise.all(toShift.map(t => {
      const newDesc = t.description!.replace(/\b(\d{1,2}:\d{2})\b/g, match => {
        const [h, m] = match.split(':').map(Number)
        const total = Math.max(0, Math.min(23 * 60 + 59, h * 60 + m + minutes))
        return `${Math.floor(total / 60).toString().padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`
      })
      return taskService.update(t.id, { description: newDesc })
    }))
    setTasks(prev => prev.map(t => shifted.find(s => s.id === t.id) ?? t))
  }

  const reorderTasks = async (reordered: Task[]) => {
    const withNewPositions = reordered.map((t, i) => ({ ...t, position: i }))
    const ids = new Set(reordered.map(t => t.id))
    setTasks(prev => [...prev.filter(t => !ids.has(t.id)), ...withNewPositions])
    await taskService.reorder(reordered.map((t, i) => ({ id: t.id, position: i })))
  }

  const todayTasks = tasks.filter(t => {
    if (t.status === 'done') return false
    if (!t.due_date) return false
    const d = parseISO(t.due_date)
    return isValid(d) && isToday(d)
  })

  const overdueTasks = tasks.filter(t => {
    if (t.status === 'done') return false
    if (!t.due_date) return false
    const d = parseISO(t.due_date)
    return isValid(d) && isPast(d) && !isToday(d)
  })

  const thisWeekTasks = tasks.filter(t => {
    if (t.status === 'done') return false
    if (!t.due_date) return false
    const d = parseISO(t.due_date)
    if (!isValid(d) || isToday(d) || isPast(d)) return false
    return isWithinInterval(d, {
      start: startOfWeek(new Date(), { weekStartsOn: 1 }),
      end: endOfWeek(new Date(), { weekStartsOn: 1 }),
    })
  })

  const backlogTasks = tasks.filter(t => {
    if (t.status === 'done') return false
    if (!t.due_date) return true
    const d = parseISO(t.due_date)
    if (!isValid(d)) return true
    return !isToday(d) && !isPast(d) && !isWithinInterval(d, {
      start: startOfWeek(new Date(), { weekStartsOn: 1 }),
      end: endOfWeek(new Date(), { weekStartsOn: 1 }),
    })
  })

  const completedTasks = tasks.filter(t => t.status === 'done')

  // Templates: tasks with recurrence_pattern starting with 'template:'
  const templates = tasks.reduce<Record<string, Task[]>>((acc, t) => {
    if (t.recurrence_pattern?.startsWith('template:')) {
      const name = t.recurrence_pattern.slice('template:'.length)
      acc[name] = [...(acc[name] ?? []), t]
    }
    return acc
  }, {})

  const saveTemplate = async (name: string, dayTasks: Task[]) => {
    if (!user) return
    // Delete existing template with same name first
    const existing = tasks.filter(t => t.recurrence_pattern === `template:${name}`)
    await Promise.all(existing.map(t => taskService.delete(t.id)))
    // Create new template tasks
    const created = await Promise.all(
      dayTasks.map((t, i) => taskService.create({
        user_id: user.id,
        title: t.title,
        description: t.description,
        status: 'todo',
        priority: t.priority,
        due_date: null,
        is_recurring: false,
        recurrence_pattern: `template:${name}`,
        position: i,
        completed_at: null,
      }))
    )
    setTasks(prev => [
      ...prev.filter(t => t.recurrence_pattern !== `template:${name}`),
      ...created,
    ])
  }

  const applyTemplate = async (name: string, date: string) => {
    if (!user) return
    const templateTasks = tasks.filter(t => t.recurrence_pattern === `template:${name}`)
    const created = await Promise.all(
      templateTasks.map((t, i) => taskService.create({
        user_id: user.id,
        title: t.title,
        description: t.description,
        status: 'todo',
        priority: t.priority,
        due_date: date,
        is_recurring: false,
        recurrence_pattern: null,
        position: i,
        completed_at: null,
      }))
    )
    setTasks(prev => [...prev, ...created])
  }

  const deleteTemplate = async (name: string) => {
    const toDelete = tasks.filter(t => t.recurrence_pattern === `template:${name}`)
    await Promise.all(toDelete.map(t => taskService.delete(t.id)))
    setTasks(prev => prev.filter(t => t.recurrence_pattern !== `template:${name}`))
  }

  return {
    tasks,
    loading,
    error,
    reload: load,
    createTask,
    updateTask,
    deleteTask,
    completeTask,
    toggleTask,
    clearDay,
    shiftSchedule,
    reorderTasks,
    todayTasks,
    overdueTasks,
    thisWeekTasks,
    backlogTasks,
    completedTasks,
    templates,
    saveTemplate,
    applyTemplate,
    deleteTemplate,
  }
}
