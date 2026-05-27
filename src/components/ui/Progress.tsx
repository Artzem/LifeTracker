import React from 'react'
import { cn } from '@/utils/helpers'
import { motion } from 'framer-motion'

interface ProgressBarProps {
  value: number
  max?: number
  color?: string
  size?: 'xs' | 'sm' | 'md'
  showLabel?: boolean
  className?: string
  animated?: boolean
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  color,
  size = 'sm',
  showLabel,
  className,
  animated = true,
}) => {
  const pct = Math.min(Math.max((value / max) * 100, 0), 100)

  const heights = { xs: 'h-1', sm: 'h-1.5', md: 'h-2.5' }
  const getColor = () => {
    if (color) return color
    if (pct >= 100) return '#10b981'
    if (pct >= 60) return '#8b5cf6'
    if (pct >= 30) return '#f59e0b'
    return '#94a3b8'
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className={cn('flex-1 progress-bar', heights[size])}>
        {animated ? (
          <motion.div
            className="progress-fill"
            style={{ backgroundColor: getColor() }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        ) : (
          <div
            className="progress-fill"
            style={{ backgroundColor: getColor(), width: `${pct}%` }}
          />
        )}
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 w-8 text-right">
          {Math.round(pct)}%
        </span>
      )}
    </div>
  )
}

interface CircularProgressProps {
  value: number
  size?: number
  strokeWidth?: number
  color?: string
  className?: string
  children?: React.ReactNode
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  value,
  size = 64,
  strokeWidth = 6,
  color = '#8b5cf6',
  className,
  children,
}) => {
  const pct = Math.min(Math.max(value, 0), 100)
  const r = (size - strokeWidth) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-100 dark:stroke-slate-800"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  )
}
