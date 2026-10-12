import React from 'react'
import { ChevronDown } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import type { TaskStatus } from '@/types'

export const TASK_STATUSES: { value: TaskStatus; label: string; color: string; dot: string; emoji: string }[] = [
  { value: 'todo', label: 'Need to do', color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30', dot: 'bg-rose-500', emoji: '🔴' },
  { value: 'in_progress', label: 'In progress', color: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30', dot: 'bg-amber-400', emoji: '🟡' },
  { value: 'done', label: 'Done', color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30', dot: 'bg-emerald-500', emoji: '🟢' },
]

export const TaskStatusSelect: React.FC<{
  title: string
  value: TaskStatus
  onChange: (status: TaskStatus) => void
  disabled?: boolean
  compact?: boolean
}> = ({ title, value, onChange, disabled, compact }) => {
  const status = TASK_STATUSES.find(item => item.value === value) ?? TASK_STATUSES[0]
  return (
    <div className={cn('relative shrink-0 rounded-md focus-within:ring-2 focus-within:ring-violet-400', status.color, disabled && 'opacity-40')}>
      <span aria-hidden="true" className={cn('pointer-events-none flex items-center justify-center gap-1 text-[10px] font-semibold', compact ? 'px-1 py-1.5' : 'px-2 py-1.5')}>
        <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
        {!compact && status.label}
        <ChevronDown size={10} />
      </span>
      <select aria-label={`Status for ${title}`} title={`${status.label} — change status`} value={value}
        disabled={disabled} onChange={event => onChange(event.target.value as TaskStatus)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait">
        {TASK_STATUSES.map(item => <option key={item.value} value={item.value}>{item.emoji} {item.label}</option>)}
      </select>
    </div>
  )
}
