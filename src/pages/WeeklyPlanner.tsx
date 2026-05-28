import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  format, addWeeks, subWeeks, startOfWeek, addDays,
  isToday, isSameDay, parseISO, isValid,
} from 'date-fns'
import { useTasks } from '@/hooks/useTasks'
import { useGoals } from '@/hooks/useGoals'
import { useAuth } from '@/context/AuthContext'
import {
  ChevronLeft, ChevronRight, Plus, Check, X,
  Target, Calendar, ChevronDown,
} from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import type { Task, Goal } from '@/types'

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseTaskMeta(desc: string | null): { time: string | null; goalId: string | null; notes: string } {
  if (!desc) return { time: null, goalId: null, notes: '' }
  let rest = desc
  let time: string | null = null
  let goalId: string | null = null

  const timeMatch = rest.match(/^(\d{1,2}:\d{2})\n?/)
  if (timeMatch) { time = timeMatch[1]; rest = rest.slice(timeMatch[0].length) }

  const goalMatch = rest.match(/\[goal:([^\]]+)\]/)
  if (goalMatch) { goalId = goalMatch[1]; rest = rest.replace(goalMatch[0], '').trim() }

  return { time, goalId, notes: rest.trim() }
}

function encodeTaskMeta(time: string, goalId: string, notes: string): string {
  let desc = ''
  if (time) desc += `${time}\n`
  if (notes) desc += notes
  if (goalId) desc += `\n[goal:${goalId}]`
  return desc.trim()
}

function fmt12(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const dh = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${dh}:${m.toString().padStart(2, '0')} ${ampm}`
}

const PRIORITY_BORDER: Record<string, string> = {
  urgent: 'border-l-rose-500',
  high:   'border-l-orange-400',
  medium: 'border-l-violet-500',
  low:    'border-l-slate-200 dark:border-l-slate-700',
}

// ── WeeklyTaskItem ────────────────────────────────────────────────────────────

interface TaskItemProps {
  task: Task
  goals: Goal[]
  onComplete: (id: string) => void
  onDelete: (id: string) => void
}

const WeeklyTaskItem: React.FC<TaskItemProps> = ({ task, goals, onComplete, onDelete }) => {
  const { time, goalId } = parseTaskMeta(task.description)
  const goal = goalId ? goals.find(g => g.id === goalId) : null
  const done = task.status === 'done'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: done ? 0.5 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        'group relative flex items-start gap-2 px-2.5 py-2 rounded-lg border-l-2 bg-white dark:bg-slate-800/60',
        'border border-slate-100 dark:border-slate-700/50 border-l-2',
        PRIORITY_BORDER[task.priority],
        'shadow-sm hover:shadow transition-shadow'
      )}
    >
      <button
        onClick={() => onComplete(task.id)}
        className={cn(
          'mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors',
          done
            ? 'bg-emerald-500 border-emerald-500'
            : 'border-slate-300 dark:border-slate-600 hover:border-violet-500'
        )}
      >
        {done && <Check size={10} className="text-white" />}
      </button>

      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-xs font-medium leading-tight text-slate-800 dark:text-slate-200',
          done && 'line-through text-slate-400 dark:text-slate-500'
        )}>
          {task.title}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {time && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
              {fmt12(time)}
            </span>
          )}
          {goal && (
            <span
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
              style={{ background: `${goal.color}20`, color: goal.color }}
            >
              {goal.title.length > 14 ? goal.title.slice(0, 14) + '…' : goal.title}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={() => onDelete(task.id)}
        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-slate-300 hover:text-rose-400"
      >
        <X size={10} />
      </button>
    </motion.div>
  )
}

// ── QuickAdd ──────────────────────────────────────────────────────────────────

interface QuickAddProps {
  date: Date
  goals: Goal[]
  onAdd: (title: string, time: string, goalId: string) => void
  onClose: () => void
}

const QuickAdd: React.FC<QuickAddProps> = ({ goals, onAdd, onClose }) => {
  const [title, setTitle] = useState('')
  const [time, setTime]   = useState('')
  const [goalId, setGoalId] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim(), time, goalId)
    setTitle(''); setTime(''); setGoalId('')
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      onSubmit={submit}
      className="mt-1.5 p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800/50 shadow-md space-y-2"
    >
      <input
        autoFocus
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Task name…"
        className="w-full text-xs bg-transparent outline-none text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
        onKeyDown={e => e.key === 'Escape' && onClose()}
      />
      <div className="flex gap-1.5">
        <input
          type="time"
          value={time}
          onChange={e => setTime(e.target.value)}
          className="text-[10px] bg-slate-50 dark:bg-slate-700 rounded px-1.5 py-1 outline-none text-slate-600 dark:text-slate-300 w-24"
        />
        <select
          value={goalId}
          onChange={e => setGoalId(e.target.value)}
          className="flex-1 text-[10px] bg-slate-50 dark:bg-slate-700 rounded px-1.5 py-1 outline-none text-slate-600 dark:text-slate-300"
        >
          <option value="">No project</option>
          {goals.map(g => (
            <option key={g.id} value={g.id}>{g.title}</option>
          ))}
        </select>
      </div>
      <div className="flex justify-end gap-1">
        <button type="button" onClick={onClose}
          className="text-[10px] px-2 py-1 rounded text-slate-400 hover:text-slate-600">
          Cancel
        </button>
        <button type="submit"
          className="text-[10px] px-2.5 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 font-medium">
          Add
        </button>
      </div>
    </motion.form>
  )
}

// ── DayColumn ─────────────────────────────────────────────────────────────────

interface DayColumnProps {
  date: Date
  tasks: Task[]
  goals: Goal[]
  onComplete: (id: string) => void
  onDelete: (id: string) => void
  onAdd: (title: string, time: string, goalId: string, date: Date) => void
}

const DayColumn: React.FC<DayColumnProps> = ({ date, tasks, goals, onComplete, onDelete, onAdd }) => {
  const [adding, setAdding] = useState(false)
  const today = isToday(date)
  const dayName = format(date, 'EEE').toUpperCase()
  const dayNum  = format(date, 'd')
  const done    = tasks.filter(t => t.status === 'done').length
  const total   = tasks.length

  const sorted = [...tasks].sort((a, b) => {
    const ta = parseTaskMeta(a.description).time ?? '99:99'
    const tb = parseTaskMeta(b.description).time ?? '99:99'
    return ta.localeCompare(tb)
  })

  return (
    <div className={cn(
      'flex flex-col min-w-0 rounded-xl border transition-colors',
      today
        ? 'bg-violet-50/60 dark:bg-violet-950/20 border-violet-200/80 dark:border-violet-800/40'
        : 'bg-slate-50/50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-700/40'
    )}>
      {/* Day header */}
      <div className={cn(
        'px-3 py-2.5 text-center border-b',
        today
          ? 'border-violet-200/60 dark:border-violet-800/30'
          : 'border-slate-100 dark:border-slate-700/30'
      )}>
        <p className={cn(
          'text-[10px] font-semibold tracking-widest',
          today ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400 dark:text-slate-500'
        )}>
          {dayName}
        </p>
        <div className={cn(
          'text-lg font-bold leading-tight mt-0.5',
          today
            ? 'text-violet-700 dark:text-violet-300'
            : 'text-slate-700 dark:text-slate-300'
        )}>
          {dayNum}
        </div>
        {total > 0 && (
          <div className="mt-1.5 h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', today ? 'bg-violet-500' : 'bg-emerald-500')}
              style={{ width: `${(done / total) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Tasks */}
      <div className="flex-1 p-2 space-y-1.5 overflow-y-auto min-h-[120px]">
        <AnimatePresence initial={false}>
          {sorted.map(task => (
            <WeeklyTaskItem
              key={task.id}
              task={task}
              goals={goals}
              onComplete={onComplete}
              onDelete={onDelete}
            />
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {adding && (
            <QuickAdd
              date={date}
              goals={goals}
              onAdd={(title, time, goalId) => {
                onAdd(title, time, goalId, date)
                setAdding(false)
              }}
              onClose={() => setAdding(false)}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Add button */}
      {!adding && (
        <button
          onClick={() => setAdding(true)}
          className={cn(
            'mx-2 mb-2 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors',
            today
              ? 'text-violet-500 hover:bg-violet-100 dark:hover:bg-violet-900/30'
              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/40 hover:text-slate-600 dark:hover:text-slate-300'
          )}
        >
          <Plus size={12} /> Add
        </button>
      )}
    </div>
  )
}

// ── ProjectsPanel ─────────────────────────────────────────────────────────────

interface ProjectsPanelProps {
  goals: Goal[]
  tasks: Task[]
  weekStart: Date
  weekEnd: Date
}

const ProjectsPanel: React.FC<ProjectsPanelProps> = ({ goals, tasks, weekStart, weekEnd }) => {
  const [expanded, setExpanded] = useState<string | null>(null)
  const active = goals.filter(g => g.status === 'active')

  const taskCountForGoal = (goalId: string) =>
    tasks.filter(t => {
      const { goalId: gid } = parseTaskMeta(t.description)
      return gid === goalId
    }).length

  if (active.length === 0) return (
    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
      <Target size={28} className="mx-auto mb-2 opacity-40" />
      <p className="text-xs">No active projects</p>
      <a href="/goals" className="text-xs text-violet-500 hover:underline mt-1 block">Add one →</a>
    </div>
  )

  return (
    <div className="space-y-2">
      {active.map(goal => {
        const weekTasks = taskCountForGoal(goal.id)
        const next = goal.milestones?.find(m => !m.is_completed)
        const open = expanded === goal.id

        return (
          <div key={goal.id}
            className="rounded-xl border border-slate-100 dark:border-slate-700/50 bg-white dark:bg-slate-800/60 overflow-hidden shadow-sm"
          >
            <button
              onClick={() => setExpanded(open ? null : goal.id)}
              className="w-full p-3 text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: goal.color }} />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {goal.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold" style={{ color: goal.color }}>{goal.progress}%</span>
                  <ChevronDown size={12} className={cn(
                    'text-slate-400 transition-transform',
                    open && 'rotate-180'
                  )} />
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${goal.progress}%`, background: goal.color }}
                />
              </div>
              {weekTasks > 0 && (
                <p className="text-[10px] text-slate-400 mt-1.5">
                  {weekTasks} task{weekTasks !== 1 ? 's' : ''} this week
                </p>
              )}
            </button>

            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-3 pb-3 space-y-1.5 border-t border-slate-50 dark:border-slate-700/50 pt-2">
                    {next ? (
                      <div>
                        <p className="text-[10px] text-slate-400 mb-1">Next milestone</p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">{next.title}</p>
                        {next.due_date && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Due {format(parseISO(next.due_date), 'MMM d')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400">No milestones yet</p>
                    )}
                    <a
                      href="/goals"
                      className="text-[10px] text-violet-500 hover:underline block"
                    >
                      View project →
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

// ── WeeklyPlanner (main) ──────────────────────────────────────────────────────

export const WeeklyPlanner: React.FC = () => {
  const { user } = useAuth()
  const { tasks, loading, createTask, completeTask, deleteTask } = useTasks()
  const { goals } = useGoals()
  const [weekOffset, setWeekOffset] = useState(0)
  const [showProjects, setShowProjects] = useState(true)

  const weekStart = useMemo(() => {
    const base = startOfWeek(new Date(), { weekStartsOn: 1 })
    return weekOffset === 0 ? base : weekOffset > 0
      ? addWeeks(base, weekOffset)
      : subWeeks(base, Math.abs(weekOffset))
  }, [weekOffset])

  const weekEnd = addDays(weekStart, 6)

  const days = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  )

  const tasksForDay = (date: Date) =>
    tasks.filter(t => {
      if (!t.due_date) return false
      const d = parseISO(t.due_date)
      return isValid(d) && isSameDay(d, date)
    })

  const handleAdd = async (title: string, time: string, goalId: string, date: Date) => {
    if (!user) return
    await createTask({
      user_id: user.id,
      title,
      description: encodeTaskMeta(time, goalId, '') || null,
      status: 'todo',
      priority: 'medium',
      due_date: format(date, 'yyyy-MM-dd'),
      is_recurring: false,
      recurrence_pattern: null,
      position: 0,
      completed_at: null,
    })
  }

  const weekLabel = isSameDay(weekStart, startOfWeek(new Date(), { weekStartsOn: 1 }))
    ? 'This week'
    : `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-5 h-5 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
    </div>
  )

  return (
    <div className="flex h-full overflow-hidden">
      {/* Main weekly area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setWeekOffset(w => w - 1)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setWeekOffset(w => w + 1)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">
                {weekLabel}
              </h1>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {format(weekStart, 'MMMM yyyy')}
              </p>
            </div>
            {weekOffset !== 0 && (
              <button
                onClick={() => setWeekOffset(0)}
                className="text-xs text-violet-600 dark:text-violet-400 hover:underline font-medium"
              >
                Today
              </button>
            )}
          </div>

          <button
            onClick={() => setShowProjects(v => !v)}
            className={cn(
              'flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors',
              showProjects
                ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700'
            )}
          >
            <Target size={13} />
            Projects
          </button>
        </div>

        {/* Day grid */}
        <div className="flex-1 overflow-auto p-4">
          <div className="grid gap-2.5 h-full min-h-[500px]" style={{
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))'
          }}>
            {days.map(date => (
              <DayColumn
                key={date.toISOString()}
                date={date}
                tasks={tasksForDay(date)}
                goals={goals}
                onComplete={completeTask}
                onDelete={deleteTask}
                onAdd={handleAdd}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Projects panel */}
      <AnimatePresence>
        {showProjects && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="flex-shrink-0 border-l border-slate-100 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 overflow-hidden"
          >
            <div className="w-[260px] h-full flex flex-col">
              <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Active Projects
                </h2>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                <ProjectsPanel
                  goals={goals}
                  tasks={tasks}
                  weekStart={weekStart}
                  weekEnd={weekEnd}
                />
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}
