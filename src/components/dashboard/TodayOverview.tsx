import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CheckSquare } from '@/components/ui/Icons'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/utils/helpers'
import { formatDate, getDueDateColor } from '@/utils/dates'
import { PRIORITY_CONFIG } from '@/utils/constants'
import type { Task } from '@/types'

interface TodayOverviewProps {
  todayTasks: Task[]
  overdueTasks: Task[]
  onCompleteTask: (id: string) => void
}

export const TodayOverview: React.FC<TodayOverviewProps> = ({
  todayTasks,
  overdueTasks,
  onCompleteTask,
}) => {
  const allTasks = [...overdueTasks.slice(0, 2), ...todayTasks.slice(0, 3)]

  return (
    <div className="space-y-4">
      {/* Today's Tasks */}
      <Card>
        <CardHeader
          title="Today's Focus"
          description={`${todayTasks.length} tasks due today`}
          action={
            <Link to="/tasks" className="text-xs text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          }
        />

        {allTasks.length === 0 ? (
          <div className="text-center py-6">
            <CheckSquare className="h-8 w-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm text-slate-400 dark:text-slate-500">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {allTasks.map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-2.5 py-1.5"
              >
                <button
                  onClick={() => onCompleteTask(task.id)}
                  className="flex-shrink-0 w-4.5 h-4.5 rounded-full border-2 border-slate-300 dark:border-slate-600 hover:border-brand-500 transition-colors"
                  style={{ width: 18, height: 18, borderRadius: '50%' }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800 dark:text-slate-200 truncate">{task.title}</p>
                  {task.due_date && (
                    <p className={cn('text-xs', getDueDateColor(task.due_date))}>{formatDate(task.due_date)}</p>
                  )}
                </div>
                <div className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', PRIORITY_CONFIG[task.priority].dot)} />
              </motion.div>
            ))}
          </div>
        )}
      </Card>

    </div>
  )
}
