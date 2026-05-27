import React from 'react'
import { motion } from 'framer-motion'
import { Check, Flame, Pencil, Trash2, Trophy } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { todayISO, getLast30Days } from '@/utils/dates'
import { format } from 'date-fns'
import type { Habit } from '@/types'

interface HabitCardProps {
  habit: Habit
  isCompletedToday: boolean
  onToggle: (id: string) => void
  onEdit: (habit: Habit) => void
  onDelete: (id: string) => void
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  isCompletedToday,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const last14 = getLast30Days().slice(-14)
  const completedDates = new Set(habit.logs?.map(l => l.completed_date) ?? [])

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4 group hover:shadow-elevated dark:hover:shadow-elevated-dark transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0 shadow-sm"
            style={{ backgroundColor: `${habit.color}20` }}
          >
            <span>{habit.icon}</span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-none">
              {habit.name}
            </h3>
            {habit.description && (
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{habit.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(habit)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(habit.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mini heatmap — last 14 days */}
      <div className="flex gap-1 mb-3">
        {last14.map((day, i) => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const done = completedDates.has(dateStr)
          const isToday = dateStr === todayISO()
          return (
            <div
              key={i}
              title={format(day, 'MMM d')}
              className={cn(
                'flex-1 h-1.5 rounded-full transition-all',
                done ? 'opacity-100' : 'opacity-20 bg-slate-300 dark:bg-slate-700',
                isToday && !done && 'ring-1 ring-offset-1 ring-slate-400'
              )}
              style={done ? { backgroundColor: habit.color } : {}}
            />
          )
        })}
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {habit.streak ?? 0}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">streak</span>
          </div>
          {(habit.longest_streak ?? 0) > 0 && (
            <div className="flex items-center gap-1">
              <Trophy className="h-3 w-3 text-amber-500" />
              <span className="text-xs text-slate-400 dark:text-slate-500">{habit.longest_streak} best</span>
            </div>
          )}
        </div>

        {/* Complete button */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onToggle(habit.id)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200',
            isCompletedToday
              ? 'text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200'
          )}
          style={isCompletedToday ? { backgroundColor: habit.color } : {}}
        >
          {isCompletedToday && <Check className="h-3.5 w-3.5" />}
          {isCompletedToday ? 'Done!' : 'Mark done'}
        </motion.button>
      </div>
    </motion.div>
  )
}
