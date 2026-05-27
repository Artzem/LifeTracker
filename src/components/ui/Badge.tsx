import React from 'react'
import { cn } from '@/utils/helpers'
import type { Priority } from '@/types'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'purple'
  size?: 'sm' | 'md'
  className?: string
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className,
}) => {
  const variants = {
    default: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
    success: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400',
    warning: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400',
    error:   'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400',
    info:    'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400',
    purple:  'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400',
  }

  const sizes = {
    sm: 'px-1.5 py-0.5 text-[10px] rounded-md',
    md: 'px-2 py-0.5 text-xs rounded-full',
  }

  return (
    <span className={cn('badge font-medium', variants[variant], sizes[size], className)}>
      {children}
    </span>
  )
}

const PRIORITY_BADGE: Record<Priority, { label: string; variant: BadgeProps['variant'] }> = {
  low:    { label: 'Low',    variant: 'default' },
  medium: { label: 'Medium', variant: 'warning' },
  high:   { label: 'High',   variant: 'error' },
  urgent: { label: 'Urgent', variant: 'error' },
}

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const config = PRIORITY_BADGE[priority]
  return <Badge variant={config.variant}>{config.label}</Badge>
}
