import { supabase } from '@/lib/supabase'
import type { Analytics } from '@/types'
import { format, startOfWeek, eachDayOfInterval, endOfWeek, subDays, startOfMonth } from 'date-fns'

export const analyticsService = {
  async getAnalytics(userId: string): Promise<Analytics> {
    const today = format(new Date(), 'yyyy-MM-dd')
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')

    const [
      { data: tasks },
      { data: habits },
      { data: habitLogs },
      { data: goals },
    ] = await Promise.all([
      supabase.from('tasks').select('*').eq('user_id', userId),
      supabase.from('habits').select('id, name, streak, color').eq('user_id', userId),
      supabase.from('habit_logs').select('*').eq('user_id', userId).gte('completed_date', weekStart),
      supabase.from('goals').select('*').eq('user_id', userId),
    ])

    const allTasks = tasks ?? []
    const allHabits = habits ?? []
    const allLogs = habitLogs ?? []
    const allGoals = goals ?? []

    const tasksCompletedToday = allTasks.filter(t => t.completed_at?.startsWith(today)).length
    const tasksCompletedThisWeek = allTasks.filter(t => t.completed_at >= weekStart).length
    const habitsCompletedToday = allLogs.filter(l => l.completed_date === today).length
    const activeGoals = allGoals.filter(g => g.status === 'active').length
    const goalsCompletedThisMonth = allGoals.filter(
      g => g.status === 'completed' && g.updated_at >= monthStart
    ).length

    const habitConsistencyScore = allHabits.length > 0
      ? Math.round((habitsCompletedToday / allHabits.length) * 100)
      : 0

    const productivityScore = Math.round(
      (tasksCompletedToday * 20 + habitConsistencyScore * 0.5 +
        activeGoals * 5) / 10
    )

    const weekDays = eachDayOfInterval({
      start: startOfWeek(new Date(), { weekStartsOn: 1 }),
      end: endOfWeek(new Date(), { weekStartsOn: 1 }),
    })

    const weeklyTaskData = weekDays.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const dayLabel = format(day, 'EEE')
      const total = allTasks.filter(t => t.due_date === dayStr).length
      const completed = allTasks.filter(t =>
        t.completed_at?.startsWith(dayStr) && t.status === 'done'
      ).length
      return { day: dayLabel, completed, total: Math.max(total, completed) }
    })

    const habitStreakData = allHabits
      .sort((a, b) => (b.streak ?? 0) - (a.streak ?? 0))
      .slice(0, 5)
      .map(h => ({ name: h.name, streak: h.streak ?? 0, color: h.color }))

    return {
      tasksCompletedToday,
      tasksCompletedThisWeek,
      habitsCompletedToday,
      habitConsistencyScore,
      activeGoals,
      goalsCompletedThisMonth,
      productivityScore: Math.min(productivityScore, 100),
      weeklyTaskData,
      habitStreakData,
    }
  },

  async getTaskTrendData(userId: string, days = 30) {
    const since = format(subDays(new Date(), days), 'yyyy-MM-dd')
    const { data } = await supabase
      .from('tasks')
      .select('completed_at, created_at')
      .eq('user_id', userId)
      .gte('created_at', since)

    return data ?? []
  },
}
