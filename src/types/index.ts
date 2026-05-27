export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type HabitFrequency = 'daily' | 'weekly'
export type GoalStatus = 'active' | 'completed' | 'paused'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: Priority
  due_date: string | null
  is_recurring: boolean
  recurrence_pattern: string | null
  position: number
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface Habit {
  id: string
  user_id: string
  name: string
  description: string | null
  frequency: HabitFrequency
  target_days: number[]
  color: string
  icon: string
  streak: number
  longest_streak: number
  created_at: string
  updated_at: string
  logs?: HabitLog[]
}

export interface HabitLog {
  id: string
  habit_id: string
  user_id: string
  completed_date: string
  created_at: string
}

export interface Goal {
  id: string
  user_id: string
  title: string
  description: string | null
  status: GoalStatus
  progress: number
  target_date: string | null
  color: string
  position: number
  created_at: string
  updated_at: string
  milestones?: Milestone[]
}

export interface Milestone {
  id: string
  goal_id: string
  user_id: string
  title: string
  is_completed: boolean
  due_date: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface Analytics {
  tasksCompletedToday: number
  tasksCompletedThisWeek: number
  habitsCompletedToday: number
  habitConsistencyScore: number
  activeGoals: number
  goalsCompletedThisMonth: number
  productivityScore: number
  weeklyTaskData: { day: string; completed: number; total: number }[]
  habitStreakData: { name: string; streak: number; color: string }[]
}
