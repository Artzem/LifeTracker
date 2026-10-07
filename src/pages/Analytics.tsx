import React from 'react'
import { motion } from 'framer-motion'
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid,
} from 'recharts'
import { Header } from '@/components/layout/Header'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageLoader } from '@/components/ui/Spinner'
import { useTasks } from '@/hooks/useTasks'
import { useGoals } from '@/hooks/useGoals'
import { useTheme } from '@/context/ThemeContext'
import { getLast30Days } from '@/utils/dates'
import { format } from 'date-fns'
import { todayISO } from '@/utils/dates'

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; dataKey: string; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-elevated text-xs">
      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>{p.dataKey}: {p.value}</p>
      ))}
    </div>
  )
}

export const Analytics: React.FC = () => {
  const { tasks, loading: tLoading } = useTasks()
  const { goals, loading: gLoading } = useGoals()
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const loading = tLoading || gLoading

  const last30 = getLast30Days()

  const taskCompletionData = last30.map(day => {
    const dateStr = format(day, 'yyyy-MM-dd')
    const completed = tasks.filter(t => t.completed_at?.startsWith(dateStr)).length
    return { date: format(day, 'MMM d'), completed }
  }).slice(-14)

  const goalProgressData = goals
    .filter(g => g.status === 'active')
    .slice(0, 5)
    .map(g => ({
      name: g.title.length > 14 ? g.title.slice(0, 14) + '…' : g.title,
      progress: g.progress,
      fill: g.color,
    }))

  const today = todayISO()
  const tasksCompletedToday = tasks.filter(t => t.completed_at?.startsWith(today)).length
  const activeGoals = goals.filter(g => g.status === 'active').length
  const avgGoalProgress = activeGoals > 0
    ? Math.round(goals.filter(g => g.status === 'active').reduce((s, g) => s + g.progress, 0) / activeGoals)
    : 0

  if (loading) return <PageLoader />

  const gridColor = isDark ? '#1e293b' : '#f1f5f9'
  const axisColor = isDark ? '#475569' : '#94a3b8'

  return (
    <div className="animate-fade-in">
      <Header title="Analytics" description="Your productivity insights" />

      <div className="p-6 max-w-6xl mx-auto space-y-6">
        {/* Summary row */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            { label: 'Tasks today', value: tasksCompletedToday, color: '#8b5cf6' },
            { label: 'Active goals', value: activeGoals, color: '#06b6d4' },
            { label: 'Avg goal progress', value: `${avgGoalProgress}%`, color: '#10b981' },
          ].map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card p-4"
            >
              <p className="text-2xl font-bold" style={{ color: item.color }}>{item.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Charts grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Task completion */}
          <Card>
            <CardHeader title="Tasks Completed" description="Last 14 days" />
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={taskCompletionData} barSize={16}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} interval={2} />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="completed" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Goal progress */}
          <Card>
            <CardHeader title="Goal Progress" description="Active goals completion %" />
            {goalProgressData.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">Create goals to track progress</p>
            ) : (
              <div className="space-y-3 mt-1">
                {goalProgressData.map(g => (
                  <div key={g.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 dark:text-slate-400">{g.name}</span>
                      <span className="font-semibold" style={{ color: g.fill }}>{g.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: g.fill }}
                        initial={{ width: 0 }}
                        animate={{ width: `${g.progress}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
