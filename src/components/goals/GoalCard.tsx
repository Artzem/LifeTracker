import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronRight, Pencil, Trash2, Plus, Target } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { formatDate, daysUntil } from '@/utils/dates'
import { ProgressBar } from '@/components/ui/Progress'
import { MilestoneList } from './MilestoneList'
import type { Goal } from '@/types'

interface GoalCardProps {
  goal: Goal
  onEdit: (goal: Goal) => void
  onDelete: (id: string) => void
  onAddMilestone: (goalId: string) => void
  onToggleMilestone: (goalId: string, milestoneId: string) => void
  onDeleteMilestone: (goalId: string, milestoneId: string) => void
}

export const GoalCard: React.FC<GoalCardProps> = ({
  goal,
  onEdit,
  onDelete,
  onAddMilestone,
  onToggleMilestone,
  onDeleteMilestone,
}) => {
  const [expanded, setExpanded] = useState(true)
  const days = daysUntil(goal.target_date)
  const milestones = goal.milestones ?? []
  const completedMilestones = milestones.filter(m => m.is_completed).length

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="card group"
    >
      {/* Header */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ backgroundColor: `${goal.color}20` }}
        >
          <Target className="h-5 w-5" style={{ color: goal.color }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">{goal.title}</h3>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
              onClick={e => e.stopPropagation()}>
              <button onClick={() => onEdit(goal)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => onDelete(goal.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {goal.description && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-2">{goal.description}</p>
          )}

          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{completedMilestones}/{milestones.length} milestones</span>
              <span className="font-semibold" style={{ color: goal.color }}>{goal.progress}%</span>
            </div>
            <ProgressBar value={goal.progress} color={goal.color} animated />
          </div>

          <div className="flex items-center gap-3 mt-2">
            {goal.target_date && (
              <span className={cn(
                'text-xs',
                days !== null && days < 0 ? 'text-rose-500' :
                days !== null && days < 7 ? 'text-amber-500' :
                'text-slate-400 dark:text-slate-500'
              )}>
                {days !== null && days < 0 ? `${Math.abs(days)}d overdue` :
                 days === 0 ? 'Due today' :
                 days !== null ? `${days}d left` : formatDate(goal.target_date)}
              </span>
            )}
            <span className={cn(
              'text-xs px-2 py-0.5 rounded-full font-medium',
              goal.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400' :
              goal.status === 'paused' ? 'bg-slate-100 dark:bg-slate-800 text-slate-500' :
              'bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-400'
            )}>
              {goal.status}
            </span>
          </div>
        </div>

        <div className="text-slate-400 dark:text-slate-600 flex-shrink-0 mt-1">
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </div>
      </div>

      {/* Milestones */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-800 pt-3">
              <MilestoneList
                milestones={milestones}
                goalId={goal.id}
                onToggle={onToggleMilestone}
                onDelete={onDeleteMilestone}
              />
              <button
                onClick={() => onAddMilestone(goal.id)}
                className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors mt-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Add milestone
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
