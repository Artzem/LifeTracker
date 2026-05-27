import {
  format, isToday, isTomorrow, isYesterday, isPast,
  startOfWeek, endOfWeek, eachDayOfInterval, subDays,
  differenceInDays, startOfDay, parseISO, isValid
} from 'date-fns'

export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return ''
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d, yyyy')
}

export const formatShortDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return ''
  return format(d, 'MMM d')
}

export const formatDateForInput = (date: string | Date): string => {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return ''
  return format(d, 'yyyy-MM-dd')
}

export const isOverdue = (date: string | null): boolean => {
  if (!date) return false
  const d = parseISO(date)
  return isValid(d) && isPast(d) && !isToday(d)
}

export const getDueDateColor = (date: string | null): string => {
  if (!date) return 'text-slate-400'
  const d = parseISO(date)
  if (!isValid(d)) return 'text-slate-400'
  if (isPast(d) && !isToday(d)) return 'text-rose-500'
  if (isToday(d)) return 'text-amber-500'
  if (isTomorrow(d)) return 'text-orange-400'
  return 'text-slate-400 dark:text-slate-500'
}

export const getWeekDays = (): Date[] => {
  const now = new Date()
  const start = startOfWeek(now, { weekStartsOn: 1 })
  const end = endOfWeek(now, { weekStartsOn: 1 })
  return eachDayOfInterval({ start, end })
}

export const getLast30Days = (): Date[] => {
  const today = startOfDay(new Date())
  return Array.from({ length: 30 }, (_, i) => subDays(today, 29 - i))
}

export const getLast12Weeks = (): Date[][] => {
  const today = startOfDay(new Date())
  const weeks: Date[][] = []
  for (let w = 11; w >= 0; w--) {
    const weekDays: Date[] = []
    for (let d = 6; d >= 0; d--) {
      weekDays.push(subDays(today, w * 7 + d))
    }
    weeks.push(weekDays)
  }
  return weeks
}

export const todayISO = (): string => format(new Date(), 'yyyy-MM-dd')

export const daysUntil = (date: string | null): number | null => {
  if (!date) return null
  const d = parseISO(date)
  if (!isValid(d)) return null
  return differenceInDays(d, startOfDay(new Date()))
}
