import type { Task, TaskCategory, AcademicClass } from '@/types'
export const CATEGORIES: { value: TaskCategory; label: string; color: string }[] = [
  { value: 'academic', label: 'Academic', color: '#3b82f6' },
  { value: 'personal', label: 'Personal', color: '#ec4899' },
  { value: 'work', label: 'Work', color: '#8b5cf6' },
  { value: 'finance', label: 'Finance', color: '#10b981' },
  { value: 'other', label: 'Other', color: '#64748b' },
]
export const DEFAULT_CLASSES: AcademicClass[] = [
  { id: 'csci3081w', name: 'CSCI 3081W', color: '#3b82f6' },
  { id: 'csci4511w', name: 'CSCI 4511W', color: '#8b5cf6' },
  { id: 'madr3012', name: 'MADR 3012', color: '#f97316' },
  { id: 'span1001', name: 'SPAN 1001', color: '#22c55e' },
]
export const taskCategory = (task: Task): TaskCategory => task.category ?? (task.is_academic ? 'academic' : 'other')
export const taskColor = (task: Task, classes: AcademicClass[]) =>
  (taskCategory(task) === 'academic' && classes.find(c => c.id === task.class_id)?.color) || CATEGORIES.find(c => c.value === taskCategory(task))!.color

// Versioned metadata envelope reuses the existing text field. Legacy recurrence
// and planner payloads remain intact, with no destructive schema migration.
export function decodeTask(task: Task): Task {
  if (!task.recurrence_pattern?.startsWith('metadata:v1:')) return task
  try {
    const { pattern, category, class_id, start_date, duration } = JSON.parse(task.recurrence_pattern.slice(12))
    return { ...task, recurrence_pattern: pattern ?? null, category, class_id, start_date, duration }
  } catch { return task }
}
export function encodeTask(task: Partial<Task>): Partial<Task> {
  const { category, class_id, start_date, duration, ...record } = task
  if (category !== undefined || class_id !== undefined || start_date !== undefined || duration !== undefined) {
    record.recurrence_pattern = `metadata:v1:${JSON.stringify({ pattern: record.recurrence_pattern ?? null, category, class_id, start_date, duration })}`
  }
  return record
}
