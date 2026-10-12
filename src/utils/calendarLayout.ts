import type { Task } from '@/types'
import { planningRange } from './monthlyPlanner'
export interface CalendarSegment { task: Task; start: number; end: number; lane: number; continuesBefore: boolean; continuesAfter: boolean }
export function calendarSegments(entries: Task[], dates: string[]): CalendarSegment[] {
  const occupied: number[] = []
  return entries.flatMap(task => {
    const range = planningRange(task)
    if (!range || range.start > dates[6] || range.end < dates[0]) return []
    const start = dates.findIndex(date => date >= range.start)
    let end = 6
    while (dates[end] > range.end) end--
    let lane = occupied.findIndex(last => last < start)
    if (lane === -1) lane = occupied.length
    occupied[lane] = end
    return [{ task, start, end, lane, continuesBefore: range.start < dates[0], continuesAfter: range.end > dates[6] }]
  })
}
