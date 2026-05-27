import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CheckSquare, Flame } from '@/components/ui/Icons'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/utils/helpers'
import { formatDate, getDueDateColor } from '@/utils/dates'
import { PRIORITY_CONFIG } from '@/utils/constants'
import type { Task, Habit } from '@/types'
import { todayISO } from '@/utils/dates'

interface TodayOverviewProps {
  todayTasks: Task[]
  overdueTasks: Task[]
  habits: Habit[]
  onCompleteTask: (id: string) => void
  onToggleHabit: (id: string) => void
  isHabitCompleted: (id: string) => boolean
}

export const TodayOverview: React.FC<TodayOverviewProps> = ({
  todayTasks,
  overdueTasks,
  habits,
  onCompleteTask,
  onToggleHabit,
  isHabitCompleted,
}) => {
  const allTasks = [...overdueTasks.slice(0, 2), ...todayTasks.slice(0, 3)]
  const displayHabits = habits.slice(0, 5)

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

      {/* Today's Habits */}
      <Card>
        <CardHeader
          title="Today's Habits"
          description={`${habits.filter(h => isHabitCompleted(h.id)).length}/${habits.length} completed`}
          action={
            <Link to="/habits" className="text-xs text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          }
        />

        {displayHabits.length === 0 ? (
          <div className="text-center py-6">
            <Flame className="h-8 w-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm text-slate-400 dark:text-slate-500">No habits tracked yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayHabits.map((habit, i) => {
              const done = isHabitCompleted(habit.id)
              return (
                <motion.div
                  key={habit.id}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-2.5"
                >
                  <span className="text-base leading-none flex-shrink-0">{habit.icon}</span>
                  <p className={cn(
                    'flex-1 text-sm truncate',
                    done ? 'line-through text-slate-400 dark:text-slate-600' : 'text-slate-800 dark:text-slate-200'
                  )}>
                    {habit.name}
                  </p>
                  <button
                    onClick={() => onToggleHabit(habit.id)}
                    className={cn(
                      'w-6 h-6 rounded-full flex items-center justify-center transition-all flex-shrink-0',
                      done ? 'text-white' : 'border-2 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    )}
                    style={done ? { backgroundColor: habit.color } : {}}
                  >
                    {done && <span className="text-[10px] font-bold">✓</span>}
                  </button>
                </motion.div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
