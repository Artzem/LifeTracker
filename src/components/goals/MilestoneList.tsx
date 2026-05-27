import React from 'react'
import { Check, Trash2 } from '@/components/ui/Icons'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/utils/helpers'
import { formatShortDate } from '@/utils/dates'
import type { Milestone } from '@/types'

interface MilestoneListProps {
  milestones: Milestone[]
  goalId: string
  onToggle: (goalId: string, milestoneId: string) => void
  onDelete: (goalId: string, milestoneId: string) => void
}

export const MilestoneList: React.FC<MilestoneListProps> = ({
  milestones,
  goalId,
  onToggle,
  onDelete,
}) => {
  if (milestones.length === 0) {
    return (
      <p className="text-xs text-slate-400 dark:text-slate-600 py-1">
        No milestones yet — add one to track progress
      </p>
    )
  }

  return (
    <ul className="space-y-1">
      <AnimatePresence mode="popLayout">
        {milestones.map(milestone => (
          <motion.li
            key={milestone.id}
            layout
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            className="group flex items-center gap-2.5"
          >
            <button
              onClick={() => onToggle(goalId, milestone.id)}
              className={cn(
                'flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all',
                milestone.is_completed
                  ? 'bg-emerald-500 border-emerald-500'
                  : 'border-slate-300 dark:border-slate-600 hover:border-emerald-400'
              )}
            >
              {milestone.is_completed && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
            </button>

            <span className={cn(
              'flex-1 text-xs',
              milestone.is_completed
                ? 'line-through text-slate-400 dark:text-slate-600'
                : 'text-slate-700 dark:text-slate-300'
            )}>
              {milestone.title}
            </span>

            {milestone.due_date && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0">
                {formatShortDate(milestone.due_date)}
              </span>
            )}

            <button
              onClick={() => onDelete(goalId, milestone.id)}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-300 hover:text-rose-400 transition-all flex-shrink-0"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
