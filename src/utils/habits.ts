// Daily habits: pure data helpers, no React or storage. Days are local calendar
// keys ('yyyy-MM-dd') in the user's configured timezone.

export interface HabitItem { id: string; label: string; required: boolean }
export interface HabitCategory { id: string; name: string; emoji: string; notes: string; items: HabitItem[] }
// `done` is frozen when a day ends, so editing a checklist later never rewrites history.
export interface HabitDay { checked: string[]; done: boolean }
export interface HabitsData {
  version: 1
  timezone: string
  categories: HabitCategory[]
  log: Record<string, Record<string, HabitDay>>
  updatedAt: string
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

export const browserTimezone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}

export function isValidTimezone(tz: string): boolean {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true } catch { return false }
}

export function dayKeyIn(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: isValidTimezone(timezone) ? timezone : 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => parts.find(p => p.type === type)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

// Calendar arithmetic on the key itself; UTC avoids DST shifts.
export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export function defaultHabits(timezone = browserTimezone()): HabitsData {
  return {
    version: 1, timezone, log: {}, updatedAt: new Date(0).toISOString(),
    categories: [
      { id: 'spanish', name: 'Spanish', emoji: '🇪🇸', notes: '', items: [
        { id: 'duolingo', label: 'Complete 3 Duolingo lessons', required: true },
        { id: 'language-transfer', label: 'Complete 2 Language Transfer lessons', required: true },
        { id: 'conversation', label: 'Have 1 conversation in Spanish', required: true },
      ] },
      { id: 'ai-dev', name: 'AI Development', emoji: '🤖', notes: '', items: [
        { id: 'ai-lesson', label: 'Watch 1 video or lesson about AI development', required: true },
      ] },
    ],
  }
}

// Required items must all be checked. A list with no required items counts as
// complete once every item is checked; an empty list never completes.
export function requiredItems(category: HabitCategory): HabitItem[] {
  const required = category.items.filter(i => i.required)
  return required.length ? required : category.items
}

export function isComplete(category: HabitCategory, checked: string[]): boolean {
  const targets = requiredItems(category)
  return targets.length > 0 && targets.every(i => checked.includes(i.id))
}

export function dayOf(data: HabitsData, categoryId: string, day: string): HabitDay {
  return data.log[categoryId]?.[day] ?? { checked: [], done: false }
}

// A day that is not done yet does not break the streak until it ends: the
// count runs back from today if today is done, otherwise from yesterday.
export function currentStreak(data: HabitsData, categoryId: string, today: string): number {
  const log = data.log[categoryId] ?? {}
  let day = log[today]?.done ? today : shiftDay(today, -1)
  let count = 0
  while (log[day]?.done) { count++; day = shiftDay(day, -1) }
  return count
}

export function bestStreak(data: HabitsData, categoryId: string): number {
  const days = Object.keys(data.log[categoryId] ?? {}).filter(d => data.log[categoryId][d].done).sort()
  let best = 0, run = 0, prev = ''
  for (const day of days) {
    run = prev && shiftDay(prev, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    prev = day
  }
  return best
}

const touch = (data: HabitsData): HabitsData => ({ ...data, updatedAt: new Date().toISOString() })

function withDay(data: HabitsData, categoryId: string, day: string, checked: string[]): HabitsData {
  const category = data.categories.find(c => c.id === categoryId)
  if (!category) return data
  const valid = checked.filter(id => category.items.some(i => i.id === id))
  return touch({ ...data, log: { ...data.log, [categoryId]: {
    ...(data.log[categoryId] ?? {}), [day]: { checked: valid, done: isComplete(category, valid) },
  } } })
}

export function toggleItem(data: HabitsData, categoryId: string, itemId: string, day: string): HabitsData {
  const { checked } = dayOf(data, categoryId, day)
  return withDay(data, categoryId, day, checked.includes(itemId) ? checked.filter(id => id !== itemId) : [...checked, itemId])
}

// Checklist edits re-evaluate today only; past days keep the result they had.
function editCategory(data: HabitsData, categoryId: string, today: string, edit: (c: HabitCategory) => HabitCategory): HabitsData {
  const next = { ...data, categories: data.categories.map(c => c.id === categoryId ? edit(c) : c) }
  return data.log[categoryId]?.[today] ? withDay(next, categoryId, today, dayOf(next, categoryId, today).checked) : touch(next)
}

export function addCategory(data: HabitsData, name: string, emoji = '✨'): HabitsData {
  return touch({ ...data, categories: [...data.categories, { id: uid(), name, emoji, notes: '', items: [] }] })
}

export function updateCategory(data: HabitsData, categoryId: string, patch: Partial<Pick<HabitCategory, 'name' | 'emoji' | 'notes'>>, today: string): HabitsData {
  return editCategory(data, categoryId, today, c => ({ ...c, ...patch }))
}

export function deleteCategory(data: HabitsData, categoryId: string): HabitsData {
  const { [categoryId]: _removed, ...log } = data.log
  return touch({ ...data, categories: data.categories.filter(c => c.id !== categoryId), log })
}

export function addItem(data: HabitsData, categoryId: string, label: string, today: string): HabitsData {
  return editCategory(data, categoryId, today, c => ({ ...c, items: [...c.items, { id: uid(), label, required: true }] }))
}

export function updateItem(data: HabitsData, categoryId: string, itemId: string, patch: Partial<Omit<HabitItem, 'id'>>, today: string): HabitsData {
  return editCategory(data, categoryId, today, c => ({ ...c, items: c.items.map(i => i.id === itemId ? { ...i, ...patch } : i) }))
}

export function deleteItem(data: HabitsData, categoryId: string, itemId: string, today: string): HabitsData {
  return editCategory(data, categoryId, today, c => ({ ...c, items: c.items.filter(i => i.id !== itemId) }))
}

export function normalizeHabits(value: unknown): HabitsData | null {
  const v = value as Partial<HabitsData> | null
  if (!v || !Array.isArray(v.categories)) return null
  return { version: 1, timezone: v.timezone || browserTimezone(), categories: v.categories, log: v.log ?? {}, updatedAt: v.updatedAt ?? new Date(0).toISOString() }
}
