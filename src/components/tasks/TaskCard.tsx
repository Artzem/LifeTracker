import { TaskCategoryBadge } from './TaskCategoryBadge'
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, GripVertical, Pencil, Trash2, Calendar, RotateCcw } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { formatDate, getDueDateColor, isOverdue } from '@/utils/dates'
import { PRIORITY_CONFIG } from '@/utils/constants'
import type { Task } from '@/types'

interface TaskCardProps {
  task: Task
  onComplete: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  dragHandleProps?: object
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onComplete,
  onEdit,
  onDelete,
  dragHandleProps,
}) => {
  const [error, setError] = useState('')
  const [completing, setCompleting] = useState(false)
  const isDone = task.status === 'done'
  const priority = PRIORITY_CONFIG[task.priority]

  const handleComplete = async () => {
    setCompleting(true)
    setError('')
    try { await onComplete(task.id) } catch { setError('Could not update task. Please try again.') } finally { setCompleting(false) }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -10, scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'group flex items-start gap-3 px-4 py-3 rounded-xl border transition-all duration-150',
        'bg-white dark:bg-slate-900 hover:shadow-card dark:hover:shadow-card-dark',
        isDone
          ? 'border-slate-100 dark:border-slate-800/50 opacity-60'
          : 'border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700',
        isOverdue(task.due_date) && !isDone && 'border-rose-200/60 dark:border-rose-900/30'
      )}
    >
      {/* Drag handle */}
      <div
        {...dragHandleProps}
        className="drag-handle mt-0.5 text-slate-300 dark:text-slate-700 hover:text-slate-400 dark:hover:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      {/* Checkbox */}
      <button
        aria-label={`${isDone ? 'Reopen' : 'Complete'} ${task.title}`}
        onClick={handleComplete}
        disabled={completing}
        className={cn(
          'flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 transition-all duration-150',
          isDone
            ? 'bg-emerald-500 border-emerald-500'
            : 'border-slate-300 dark:border-slate-600 hover:border-brand-500 dark:hover:border-brand-400',
          completing && 'animate-pulse-soft'
        )}
      >
        {isDone && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-2 flex-wrap">
          <span className={cn(
            'text-sm font-medium leading-snug',
            isDone
              ? 'line-through text-slate-400 dark:text-slate-600'
              : 'text-slate-900 dark:text-slate-100'
          )}>
            {task.title}
          </span>
          <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0', priority.dot)} title={priority.label} />
        </div>

        {error && <p role="alert" className="text-xs text-rose-500">{error}</p>}
        {task.description && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">{task.description}</p>
        )}

        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {task.due_date && (
            <span className={cn('flex items-center gap-1 text-xs', getDueDateColor(task.due_date))}>
              <Calendar className="h-3 w-3" />
              {formatDate(task.due_date)}
            </span>
          )}
          <TaskCategoryBadge task={task} />
          {task.is_recurring && (
            <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
              <RotateCcw className="h-3 w-3" />
              Recurring
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          aria-label={`Edit ${task.title}`}
          onClick={() => onEdit(task)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label={`Delete ${task.title}`}
          onClick={() => onDelete(task.id)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  )
}
