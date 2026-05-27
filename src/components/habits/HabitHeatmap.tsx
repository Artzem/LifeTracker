import React from 'react'
import { format, startOfWeek, eachDayOfInterval, subWeeks } from 'date-fns'
import { cn } from '@/utils/helpers'
import type { Habit } from '@/types'

interface HabitHeatmapProps {
  habit: Habit
  weeks?: number
}

export const HabitHeatmap: React.FC<HabitHeatmapProps> = ({ habit, weeks = 12 }) => {
  const completedDates = new Set(habit.logs?.map(l => l.completed_date) ?? [])

  const today = new Date()
  const startDate = startOfWeek(subWeeks(today, weeks - 1), { weekStartsOn: 1 })
  const allDays = eachDayOfInterval({ start: startDate, end: today })

  const grid: Date[][] = []
  let week: Date[] = []
  allDays.forEach((day, i) => {
    week.push(day)
    if (week.length === 7 || i === allDays.length - 1) {
      grid.push(week)
      week = []
    }
  })

  const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex gap-1" style={{ minWidth: `${weeks * 14}px` }}>
        {grid.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => {
              const dateStr = format(day, 'yyyy-MM-dd')
              const done = completedDates.has(dateStr)
              const isToday = dateStr === format(today, 'yyyy-MM-dd')
              return (
                <div
                  key={di}
                  title={`${format(day, 'MMM d')}${done ? ' ✓' : ''}`}
                  className={cn(
                    'w-3 h-3 rounded-sm transition-all cursor-default',
                    done ? 'opacity-100' : 'bg-slate-100 dark:bg-slate-800',
                    isToday && 'ring-1 ring-offset-1 ring-slate-400 dark:ring-slate-500'
                  )}
                  style={done ? { backgroundColor: habit.color } : {}}
                />
              )
            })}
            {/* Day labels only on first week */}
            {wi === 0 && (
              <div className="flex flex-col gap-1 mt-1">
                {DAYS.map((d, i) => (
                  <span key={i} className="w-3 text-center text-[9px] text-slate-400 leading-3">{d}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
