import React from 'react'
import { motion } from 'framer-motion'
import { CheckSquare, Flame, Target, Zap, TrendingUp, Award } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  color: string
  bgColor: string
  trend?: { value: number; positive: boolean }
  index?: number
}

const StatCard: React.FC<StatCardProps> = ({
  title, value, subtitle, icon: Icon, color, bgColor, trend, index = 0
}) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: index * 0.06 }}
    className="card p-5 hover:shadow-elevated dark:hover:shadow-elevated-dark transition-all duration-200"
  >
    <div className="flex items-start justify-between mb-3">
      <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', bgColor)}>
        <Icon className="h-4.5 w-4.5" style={{ width: 18, height: 18, color }} />
      </div>
      {trend && (
        <span className={cn('text-xs font-medium flex items-center gap-0.5', trend.positive ? 'text-emerald-600' : 'text-rose-500')}>
          <TrendingUp className="h-3 w-3" />
          {trend.value}%
        </span>
      )}
    </div>
    <div>
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-none">{value}</p>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">{title}</p>
      {subtitle && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
  </motion.div>
)

interface StatsGridProps {
  tasksToday: number
  habitsToday: number
  totalHabits: number
  activeGoals: number
  productivityScore: number
  habitConsistency: number
}

export const StatsGrid: React.FC<StatsGridProps> = ({
  tasksToday,
  habitsToday,
  totalHabits,
  activeGoals,
  productivityScore,
  habitConsistency,
}) => {
  const stats = [
    {
      title: 'Tasks Completed',
      value: tasksToday,
      subtitle: 'today',
      icon: CheckSquare,
      color: '#8b5cf6',
      bgColor: 'bg-brand-50 dark:bg-brand-950/40',
    },
    {
      title: 'Habits Done',
      value: `${habitsToday}/${totalHabits}`,
      subtitle: 'today',
      icon: Flame,
      color: '#f97316',
      bgColor: 'bg-orange-50 dark:bg-orange-950/30',
    },
    {
      title: 'Active Goals',
      value: activeGoals,
      subtitle: 'in progress',
      icon: Target,
      color: '#06b6d4',
      bgColor: 'bg-cyan-50 dark:bg-cyan-950/30',
    },
    {
      title: 'Habit Consistency',
      value: `${habitConsistency}%`,
      subtitle: 'today',
      icon: Award,
      color: '#10b981',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
    },
    {
      title: 'Productivity Score',
      value: productivityScore,
      subtitle: 'out of 100',
      icon: Zap,
      color: '#f59e0b',
      bgColor: 'bg-amber-50 dark:bg-amber-950/30',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {stats.map((stat, i) => (
        <StatCard key={stat.title} {...stat} index={i} />
      ))}
    </div>
  )
}
