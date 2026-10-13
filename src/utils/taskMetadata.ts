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
// Resolve legacy schedule entries by their course name without rewriting saved tasks.
export function taskClass(task: Task, classes: AcademicClass[] = DEFAULT_CLASSES): AcademicClass | undefined {
  if (task.class_id) return classes.find(c => c.id === task.class_id)
  if (task.category && !['academic', 'other'].includes(task.category)) return undefined
  const title = task.title.toLowerCase().replace(/[^a-z0-9]/g, '')
  return classes.find(c => [c.name, c.id].some(label => {
    const code = label.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (code.length < 4) return false
    if (title === code) return true
    // The W suffix is often omitted from older course titles.
    const course = code.match(/^[a-z]+\d{3,}[a-z]?$/)
    if (!course) return false
    const stem = code.replace(/[a-z]$/, '')
    return title.startsWith(stem) && !/\d/.test(title.charAt(stem.length))
  }))
}
export const taskCategory = (task: Task, classes: AcademicClass[] = DEFAULT_CLASSES): TaskCategory =>
  task.class_id || task.is_academic || taskClass(task, classes) ? 'academic' : task.category ?? 'other'
export const taskColor = (task: Task, classes: AcademicClass[]) =>
  (taskCategory(task, classes) === 'academic' && taskClass(task, classes)?.color) ||
  CATEGORIES.find(c => c.value === taskCategory(task, classes))!.color
export const matchesTaskFilters = (task: Task, category: string, classId: string, classes: AcademicClass[]) =>
  (category === 'all' || taskCategory(task, classes) === category) &&
  (classId === 'all' || taskClass(task, classes)?.id === classId)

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
