import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, ArrowRight, Target } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { StatsGrid } from '@/components/dashboard/StatsGrid'
import { WeeklyChart } from '@/components/dashboard/WeeklyChart'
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

export const Dashboard: React.FC = () => {
  const { user } = useAuth()
  const { todayTasks, overdueTasks, completedTasks, loading: tLoading, completeTask } = useTasks()
  const { habits, loading: hLoading, toggleToday, isCompletedToday, consistencyScore } = useHabits()
  const { activeGoals, loading: gLoading } = useGoals()

  const loading = tLoading || hLoading || gLoading
  const firstName = user?.user_metadata?.full_name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'there'

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const weeklyData = [
    { day: 'Mon', completed: 0, total: 0 },
    { day: 'Tue', completed: 0, total: 0 },
    { day: 'Wed', completed: 0, total: 0 },
    { day: 'Thu', completed: 0, total: 0 },
    { day: 'Fri', completed: 0, total: 0 },
    { day: 'Sat', completed: 0, total: 0 },
    { day: 'Sun', completed: 0, total: 0 },
  ]

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header
        title={`${greeting}, ${firstName} 👋`}
        description={`${format(new Date(), 'EEEE, MMMM d')} — Let's make it count`}
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {/* Stats */}
        <StatsGrid
          tasksToday={completedTasks.filter(t => t.completed_at?.startsWith(format(new Date(), 'yyyy-MM-dd'))).length}
          habitsToday={habits.filter(h => isCompletedToday(h.id)).length}
          totalHabits={habits.length}
          activeGoals={activeGoals.length}
          productivityScore={Math.min(
            Math.round((completedTasks.filter(t => t.completed_at?.startsWith(format(new Date(), 'yyyy-MM-dd'))).length * 20) + consistencyScore * 0.5),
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

          {/* Right: Chart + Goals */}
          <div className="lg:col-span-2 space-y-4">
            <WeeklyChart data={weeklyData} />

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
