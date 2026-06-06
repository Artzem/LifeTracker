import React, { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, ArrowRight, Target, Check, X } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { StatsGrid } from '@/components/dashboard/StatsGrid'
import { TodayOverview } from '@/components/dashboard/TodayOverview'
import { Card, CardHeader } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/Progress'
import { PageLoader } from '@/components/ui/Spinner'
import { useTasks } from '@/hooks/useTasks'
import { useHabits } from '@/hooks/useHabits'
import { useGoals } from '@/hooks/useGoals'
import { useAuth } from '@/context/AuthContext'
import { daysUntil } from '@/utils/dates'
import { cn } from '@/utils/helpers'
import { format } from 'date-fns'
import type { Task } from '@/types'

// ── Quick Tasks card ──────────────────────────────────────────────────────────

const QuickTasks: React.FC<{
  tasks: Task[]
  completedToday: Task[]
  onAdd: (title: string) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}> = ({ tasks, completedToday, onAdd, onToggle, onDelete }) => {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const submit = () => {
    if (!input.trim()) return
    onAdd(input.trim())
    setInput('')
    inputRef.current?.focus()
  }

  const allItems = [
    ...tasks,
    ...completedToday,
  ]

  return (
    <Card>
      <CardHeader
        title="Quick Tasks"
        description={`${tasks.length} remaining`}
      />

      {/* Input */}
      <div className="flex items-center gap-2 mb-3">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="Call someone, send email…"
          className="flex-1 text-sm bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3 py-2 outline-none text-slate-800 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600 border border-transparent focus:border-violet-300 dark:focus:border-violet-700 transition-colors"
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-8 h-8 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Task list */}
      {allItems.length === 0 ? (
        <p className="text-sm text-slate-300 dark:text-slate-600 py-2">
          Nothing here — add a quick task above.
        </p>
      ) : (
        <div className="space-y-1">
          <AnimatePresence initial={false}>
            {allItems.map(task => {
              const done = task.status === 'done'
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  className="group flex items-center gap-2.5 py-1.5 px-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <button
                    onClick={() => onToggle(task.id)}
                    className={cn(
                      'w-4.5 h-4.5 w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
                      done
                        ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-400'
                        : 'border-slate-300 dark:border-slate-600 hover:border-violet-500 hover:scale-110'
                    )}
                  >
                    {done && <Check className="w-2.5 h-2.5 text-white" />}
                  </button>
                  <span className={cn(
                    'flex-1 text-sm',
                    done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200'
                  )}>
                    {task.title}
                  </span>
                  <button
                    onClick={() => onDelete(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-300 hover:text-rose-400 transition-all"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </Card>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const Dashboard: React.FC = () => {
  const { user } = useAuth()
  const {
    tasks, todayTasks, overdueTasks, completedTasks,
    loading: tLoading, completeTask, createTask, toggleTask, deleteTask,
  } = useTasks()
  const { habits, loading: hLoading, toggleToday, isCompletedToday, consistencyScore } = useHabits()
  const { activeGoals, loading: gLoading } = useGoals()

  const loading = tLoading || hLoading || gLoading
  const firstName = user?.user_metadata?.full_name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'there'

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const today = format(new Date(), 'yyyy-MM-dd')

  // "Quick" = no time block and no category (plain ad-hoc tasks)
  const isQuick = (t: Task) =>
    !t.recurrence_pattern?.startsWith('category:') &&
    !t.recurrence_pattern?.startsWith('template:') &&
    !t.description?.match(/^\d{1,2}:\d{2}/)

  const quickPending   = todayTasks.filter(isQuick)
  const quickCompleted = completedTasks.filter(t =>
    t.completed_at?.startsWith(today) && isQuick(t)
  )

  const handleAddQuick = async (title: string) => {
    if (!user) return
    const maxPos = tasks.filter(t => t.due_date === today).length
    await createTask({
      user_id: user.id,
      title,
      description: null,
      status: 'todo',
      priority: 'medium',
      due_date: today,
      is_recurring: false,
      recurrence_pattern: null,
      position: maxPos,
      completed_at: null,
    })
  }

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header
        title={`${greeting}, ${firstName} 👋`}
        description={`${format(new Date(), 'EEEE, MMMM d')} — Let's make it count`}
      />

      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
        {/* Stats */}
        <StatsGrid
          tasksToday={completedTasks.filter(t => t.completed_at?.startsWith(today)).length}
          habitsToday={habits.filter(h => isCompletedToday(h.id)).length}
          totalHabits={habits.length}
          activeGoals={activeGoals.length}
          productivityScore={Math.min(
            Math.round((completedTasks.filter(t => t.completed_at?.startsWith(today)).length * 20) + consistencyScore * 0.5),
            100
          )}
          habitConsistency={consistencyScore}
        />

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left: Today + Habits */}
          <div className="lg:col-span-1">
            <TodayOverview
              todayTasks={todayTasks}
              overdueTasks={overdueTasks}
              habits={habits}
              onCompleteTask={completeTask}
              onToggleHabit={toggleToday}
              isHabitCompleted={isCompletedToday}
            />
          </div>

          {/* Right: Quick Tasks + Goals */}
          <div className="lg:col-span-2 space-y-4">
            <QuickTasks
              tasks={quickPending}
              completedToday={quickCompleted}
              onAdd={handleAddQuick}
              onToggle={toggleTask}
              onDelete={deleteTask}
            />

            {/* Active Goals preview */}
            <Card>
              <CardHeader
                title="Active Goals"
                description={`${activeGoals.length} in progress`}
                action={
                  <Link to="/goals" className="text-xs text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
                    View all <ArrowRight className="h-3 w-3" />
                  </Link>
                }
              />
              {activeGoals.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-8 w-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
                  <p className="text-sm text-slate-400 dark:text-slate-500 mb-3">No active goals yet</p>
                  <Link to="/goals">
                    <button className="btn-primary btn text-xs px-3 py-1.5">
                      <Plus className="h-3.5 w-3.5" />
                      Create a goal
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeGoals.slice(0, 4).map((goal, i) => {
                    const days = daysUntil(goal.target_date)
                    return (
                      <motion.div
                        key={goal.id}
                        initial={{ opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-3"
                      >
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: goal.color }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{goal.title}</p>
                            <span className="text-xs font-semibold ml-2 flex-shrink-0" style={{ color: goal.color }}>
                              {goal.progress}%
                            </span>
                          </div>
                          <ProgressBar value={goal.progress} color={goal.color} size="xs" animated />
                        </div>
                        {days !== null && (
                          <span className={cn(
                            'text-xs flex-shrink-0',
                            days < 0 ? 'text-rose-500' : days < 7 ? 'text-amber-500' : 'text-slate-400'
                          )}>
                            {days < 0 ? `${Math.abs(days)}d ago` : days === 0 ? 'today' : `${days}d`}
                          </span>
                        )}
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
