export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskCategory = 'academic' | 'personal' | 'work' | 'finance' | 'other'
export type TaskDuration = 'day' | 'week' | 'month' | 'custom' | 'anytime'
// `discovered` marks a class inferred from task titles, not yet saved to the user's list.
export interface AcademicClass { id: string; name: string; color: string; archived?: boolean; discovered?: boolean }
export type TaskStatus = 'todo' | 'in_progress' | 'done'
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
  category?: TaskCategory
  class_id?: string | null
  start_date?: string | null
  duration?: TaskDuration
  is_academic?: boolean
  position: number
  completed_at: string | null
  created_at: string
  updated_at: string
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
  activeGoals: number
  goalsCompletedThisMonth: number
  productivityScore: number
  weeklyTaskData: { day: string; completed: number; total: number }[]
}
