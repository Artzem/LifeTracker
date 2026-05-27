import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { Card, CardHeader } from '@/components/ui/Card'
import { useTheme } from '@/context/ThemeContext'

interface WeeklyChartProps {
  data: { day: string; completed: number; total: number }[]
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean
  payload?: { value: number; dataKey: string }[]
  label?: string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-elevated text-xs">
      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="text-slate-500 dark:text-slate-400">
          {p.dataKey === 'completed' ? 'Completed' : 'Total'}: {p.value}
        </p>
      ))}
    </div>
  )
}

export const WeeklyChart: React.FC<WeeklyChartProps> = ({ data }) => {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <Card>
      <CardHeader title="This Week" description="Tasks completed vs. scheduled" />
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} barSize={20} barGap={4}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? '#1e293b' : '#f1f5f9'}
          />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 11, fill: isDark ? '#64748b' : '#94a3b8' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: isDark ? '#1e293b' : '#f8fafc', radius: 6 }} />
          <Bar dataKey="total" fill={isDark ? '#1e293b' : '#f1f5f9'} radius={[4, 4, 0, 0]} />
          <Bar dataKey="completed" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  )
}
