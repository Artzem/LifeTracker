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
// Course codes as people write them: MADR3012, CSCI 4511W, MADR-3801W.
// Three or four letters, uppercase in the original title, keeps ordinary
// wording out of the match ("Pay 2026 taxes" is not a class).
const COURSE_CODE = /\b([A-Z]{3,4})[ -]?(\d{3,4})([A-Z]?)\b/g
const codeOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]/g, '')
// The W suffix is often omitted, so CSCI 4511 and CSCI 4511W are one class.
const stemOf = (code: string) => code.replace(/[a-z]$/, '')

export function courseCodesIn(title: string): { id: string; name: string }[] {
  const found = new Map<string, { id: string; name: string }>()
  for (const [, letters, digits, suffix] of title.matchAll(COURSE_CODE)) {
    const id = `${letters}${digits}${suffix}`.toLowerCase()
    if (!found.has(id)) found.set(id, { id, name: `${letters} ${digits}${suffix}` })
  }
  return [...found.values()]
}

export function classMatchesCode(item: AcademicClass, code: string): boolean {
  return [item.id, item.name].some(label => {
    const value = codeOf(label)
    return value.length >= 4 && (value === code || stemOf(value) === stemOf(code))
  })
}

// Resolve legacy schedule entries by their course name without rewriting saved tasks.
export function taskClass(task: Task, classes: AcademicClass[] = DEFAULT_CLASSES): AcademicClass | undefined {
  if (task.class_id) return classes.find(c => c.id === task.class_id)
  if (task.category && !['academic', 'other'].includes(task.category)) return undefined
  const title = codeOf(task.title)
  const byTitle = classes.find(c => [c.name, c.id].some(label => {
    const code = codeOf(label)
    if (code.length < 4) return false
    if (title === code) return true
    const course = code.match(/^[a-z]+\d{3,}[a-z]?$/)
    if (!course) return false
    const stem = stemOf(code)
    return title.startsWith(stem) && !/\d/.test(title.charAt(stem.length))
  }))
  if (byTitle) return byTitle
  // A code further into the title still names the class: "Essay for MADR 3801W".
  for (const code of courseCodesIn(task.title)) {
    const hit = classes.find(c => classMatchesCode(c, code.id))
    if (hit) return hit
  }
  return undefined
}

const DISCOVERED_COLORS = ['#0ea5e9', '#f43f5e', '#a855f7', '#22c55e', '#f97316', '#14b8a6', '#eab308', '#6366f1']
const colorForCode = (code: string) =>
  DISCOVERED_COLORS[[...code].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7) % DISCOVERED_COLORS.length]

// A class only exists once it is in the saved list, so a task titled
// "(MADR4511W)" had nothing to link to and fell back to Other. Read the codes
// people already use in their titles and offer them as classes.
export function discoverClasses(tasks: Task[], classes: AcademicClass[]): AcademicClass[] {
  const found = new Map<string, AcademicClass>()
  for (const task of tasks) {
    if (task.category && !['academic', 'other'].includes(task.category)) continue
    for (const code of courseCodesIn(task.title)) {
      // An archived class stays archived: removing it must not resurrect it.
      if (found.has(code.id) || classes.some(c => classMatchesCode(c, code.id))) continue
      found.set(code.id, { id: code.id, name: code.name, color: colorForCode(code.id), discovered: true })
    }
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// Tasks whose title names a class the record itself does not store. They render
// correctly through taskClass(), but filters and history are safer once saved.
export function unlabeledClassTasks(tasks: Task[], classes: AcademicClass[]): { task: Task; item: AcademicClass }[] {
  return tasks.flatMap(task => {
    if (task.class_id) return []
    const item = taskClass(task, classes)
    return item ? [{ task, item }] : []
  })
}
export const taskCategory = (task: Task, classes: AcademicClass[] = DEFAULT_CLASSES): TaskCategory =>
  task.class_id || task.is_academic || taskClass(task, classes) ? 'academic' : task.category ?? 'other'
export const taskColor = (task: Task, classes: AcademicClass[]) =>
  (taskCategory(task, classes) === 'academic' && taskClass(task, classes)?.color) ||
  CATEGORIES.find(c => c.value === taskCategory(task, classes))!.color
// The filter bar offers two groups: Academic, and Personal for everything else.
export type TaskGroup = 'all' | 'academic' | 'personal'
export const matchesTaskGroup = (task: Task, group: TaskGroup, classes: AcademicClass[]) =>
  group === 'all' || (taskCategory(task, classes) === 'academic') === (group === 'academic')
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
