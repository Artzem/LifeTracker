import { endOfMonth, startOfMonth, endOfWeek, format, parseISO, startOfWeek } from 'date-fns'
import type { Task } from '@/types'

export type PlanningScope = 'day' | 'week' | 'month' | 'custom' | 'anytime'
export interface PlanningDetails {
  kind: 'task' | 'note'
  scope: PlanningScope
  anchor: string
}

export const planningDetails = (task: Task): PlanningDetails | null => {
  if (!task.recurrence_pattern?.startsWith('planner:')) return null
  try {
    const value = JSON.parse(task.recurrence_pattern.slice(8))
    if (!['task', 'note'].includes(value.kind) || !['day', 'week', 'month', 'custom', 'anytime'].includes(value.scope) ||
      typeof value.anchor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.anchor) || Number.isNaN(parseISO(value.anchor).getTime())) return null
    return value
  } catch { return null }
}

export const isPlanningEntry = (task: Task) => !!planningDetails(task) || (
  !task.recurrence_pattern && !/^\d{1,2}:\d{2}/.test(task.description ?? '')
)

export const planningDate = (task: Task): string | null => {
  if (task.due_date) return task.due_date
  const details = planningDetails(task)
  if (!details || details.scope === 'anytime') return null
  const date = parseISO(details.anchor)
  if (details.scope === 'week') return format(endOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd')
  if (details.scope === 'month') return format(endOfMonth(date), 'yyyy-MM-dd')
  return details.anchor
}

export const planningRange = (task: Task): { start: string; end: string } | null => {
  const end = planningDate(task)
  if (!end) return null
  const details = planningDetails(task)
  let start = task.start_date ?? details?.anchor ?? end
  if (!task.start_date && details?.scope === 'week') start = format(startOfWeek(parseISO(start), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  if (!task.start_date && details?.scope === 'month') start = format(startOfMonth(parseISO(start)), 'yyyy-MM-dd')
  return { start: start > end ? end : start, end }
}

export const matchesPlanningPeriod = (task: Task, scope: PlanningScope, selected: string): boolean => {
  const range = planningRange(task)
  if (scope === 'anytime') return !range
  if (!range) return false
  const date = parseISO(selected)
  const start = scope === 'month' ? format(startOfMonth(date), 'yyyy-MM-dd') : scope === 'week' ? format(startOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd') : selected
  const end = scope === 'month' ? format(endOfMonth(date), 'yyyy-MM-dd') : scope === 'week' ? format(endOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd') : selected
  return range.start <= end && range.end >= start
}

export const priorityRank = { urgent: 0, high: 1, medium: 2, low: 3 }
export const sortPlanningEntries = (a: Task, b: Task) =>
  Number(a.status === 'done') - Number(b.status === 'done') ||
  priorityRank[a.priority] - priorityRank[b.priority] ||
  (planningDate(a) ?? '9999').localeCompare(planningDate(b) ?? '9999') || a.position - b.position
