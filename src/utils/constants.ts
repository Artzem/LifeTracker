import type { Priority } from '@/types'

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; dot: string }> = {
  low:    { label: 'Low',    color: 'text-slate-500',   dot: 'bg-slate-400' },
  medium: { label: 'Medium', color: 'text-amber-600',   dot: 'bg-amber-400' },
  high:   { label: 'High',   color: 'text-orange-600',  dot: 'bg-orange-400' },
  urgent: { label: 'Urgent', color: 'text-rose-600',    dot: 'bg-rose-500' },
}

export const HABIT_COLORS = [
  '#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4',
  '#10b981', '#f59e0b', '#f97316', '#ef4444',
  '#ec4899', '#a855f7',
]

export const HABIT_ICONS = [
  '🏃', '💧', '📚', '🧘', '💪', '🥗', '😴', '🎯',
  '✍️', '🎨', '🎵', '💊', '🧹', '💰', '🧠', '❤️',
]

export const GOAL_COLORS = [
  '#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4',
  '#10b981', '#f59e0b', '#f97316', '#ef4444',
]

export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const NAV_ITEMS = [
  { path: '/',          label: 'Dashboard',  icon: 'LayoutDashboard' },
  { path: '/tasks',     label: 'Tasks',       icon: 'CheckSquare' },
  { path: '/habits',    label: 'Habits',      icon: 'Flame' },
  { path: '/goals',     label: 'Goals',       icon: 'Target' },
  { path: '/analytics', label: 'Analytics',   icon: 'BarChart2' },
] as const
