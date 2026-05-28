import React, { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  format, addDays, subDays, startOfWeek, isToday,
  parseISO, isValid, isSameDay,
} from 'date-fns'
import { useTasks } from '@/hooks/useTasks'
import { useHabits } from '@/hooks/useHabits'
import { useAuth } from '@/context/AuthContext'
import { ChevronLeft, ChevronRight, Plus, Check, X, Copy, Trash2 } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import type { Task } from '@/types'

// ── Time helpers ─────────────────────────────────────────────────────────────

function parseTime(desc: string | null): { display: string | null; sortKey: string; notes: string } {
  if (!desc) return { display: null, sortKey: '99:99', notes: '' }
  // range: "06:50 - 07:00"
  const range = desc.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})\n?(.*)$/s)
  if (range) return { display: `${range[1]} – ${range[2]}`, sortKey: range[1].padStart(5, '0'), notes: range[3].trim() }
  // single: "09:00"
  const single = desc.match(/^(\d{1,2}:\d{2})\n?(.*)$/s)
  if (single) return { display: single[1], sortKey: single[1].padStart(5, '0'), notes: single[2].trim() }
  return { display: null, sortKey: '99:99', notes: desc }
}

function buildDesc(timeFrom: string, timeTo: string, notes: string): string {
  const parts: string[] = []
  if (timeFrom) parts.push(timeTo ? `${timeFrom} - ${timeTo}` : timeFrom)
  if (notes) parts.push(notes)
  return parts.join('\n')
}

// ── Default habits to seed on first load ─────────────────────────────────────

const DEFAULT_HABITS = [
  { name: 'Spiritual',        icon: '✝️', color: '#8b5cf6' },
  { name: 'Clean',            icon: '🧹', color: '#06b6d4' },
  { name: 'Gym / Nutrition',  icon: '💪', color: '#f59e0b' },
  { name: 'Academic',         icon: '📚', color: '#10b981' },
  { name: 'Got Enough Sleep', icon: '😴', color: '#6366f1' },
]

// ── Task row ─────────────────────────────────────────────────────────────────

const TaskRow: React.FC<{
  task: Task
  onComplete: (id: string) => void
  onDelete: (id: string) => void
}> = ({ task, onComplete, onDelete }) => {
  const { display, notes } = parseTime(task.description)
  const done = task.status === 'done'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      className="group flex items-center gap-3 py-2.5 px-1 border-b border-slate-100 dark:border-slate-800/60 last:border-0"
    >
      <button
        onClick={() => onComplete(task.id)}
        className={cn(
          'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
          done
            ? 'bg-emerald-500 border-emerald-500'
            : 'border-slate-300 dark:border-slate-600 hover:border-violet-500 hover:scale-110'
        )}
      >
        {done && <Check size={10} className="text-white" />}
      </button>

      {display && (
        <span className={cn(
          'text-xs font-mono text-slate-400 dark:text-slate-500 w-28 flex-shrink-0 tabular-nums',
          done && 'line-through opacity-50'
        )}>
          {display}
        </span>
      )}

      <span className={cn(
        'flex-1 text-sm text-slate-800 dark:text-slate-200',
        done && 'line-through text-slate-400 dark:text-slate-500'
      )}>
        {task.title}{notes ? <span className="text-slate-400 text-xs ml-2">— {notes}</span> : null}
      </span>

      <button
        onClick={() => onDelete(task.id)}
        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded text-slate-300 hover:text-rose-400"
      >
        <X size={12} />
      </button>
    </motion.div>
  )
}

// ── Quick add form ────────────────────────────────────────────────────────────

const QuickAddRow: React.FC<{
  onAdd: (title: string, timeFrom: string, timeTo: string) => void
  onClose: () => void
}> = ({ onAdd, onClose }) => {
  const [title, setTitle]   = useState('')
  const [from, setFrom]     = useState('')
  const [to, setTo]         = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim(), from, to)
    setTitle(''); setFrom(''); setTo('')
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      onSubmit={submit}
      className="flex items-center gap-2 py-2.5 px-1 border-b border-violet-200 dark:border-violet-800/50"
    >
      <div className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700 flex-shrink-0" />
      <input
        autoFocus
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Task name…"
        onKeyDown={e => e.key === 'Escape' && onClose()}
        className="flex-1 text-sm bg-transparent outline-none text-slate-800 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600"
      />
      <input type="time" value={from} onChange={e => setFrom(e.target.value)}
        className="text-xs bg-slate-50 dark:bg-slate-800 rounded px-1.5 py-1 outline-none text-slate-500 w-[88px]" />
      <span className="text-slate-300 text-xs">–</span>
      <input type="time" value={to} onChange={e => setTo(e.target.value)}
        className="text-xs bg-slate-50 dark:bg-slate-800 rounded px-1.5 py-1 outline-none text-slate-500 w-[88px]" />
      <button type="submit"
        className="text-xs px-2.5 py-1 rounded-lg bg-violet-600 text-white hover:bg-violet-700 font-medium">
        Add
      </button>
      <button type="button" onClick={onClose}
        className="text-slate-300 hover:text-slate-500">
        <X size={14} />
      </button>
    </motion.form>
  )
}

// ── Habit row ────────────────────────────────────────────────────────────────

const HabitRow: React.FC<{
  name: string
  icon: string
  color: string
  done: boolean
  onToggle: () => void
}> = ({ name, icon, color, done, onToggle }) => (
  <button
    onClick={onToggle}
    className="w-full flex items-center gap-3 py-2.5 px-1 border-b border-slate-100 dark:border-slate-800/60 last:border-0 group text-left"
  >
    <div className={cn(
      'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
      done ? 'scale-105' : 'group-hover:scale-110'
    )}
      style={done
        ? { background: color, borderColor: color }
        : { borderColor: '#cbd5e1' }}
    >
      {done && <Check size={10} className="text-white" />}
    </div>
    <span className="text-base">{icon}</span>
    <span className={cn(
      'text-sm font-medium transition-colors',
      done
        ? 'line-through text-slate-400 dark:text-slate-500'
        : 'text-slate-800 dark:text-slate-200'
    )}>
      {name}
    </span>
  </button>
)

// ── Template panel ───────────────────────────────────────────────────────────

const TemplatePanel: React.FC<{
  templates: Record<string, import('@/types').Task[]>
  dayTasks: import('@/types').Task[]
  dateKey: string
  onSave: (name: string) => void
  onApply: (name: string) => void
  onDelete: (name: string) => void
  onClose: () => void
}> = ({ templates, dayTasks, dateKey, onSave, onApply, onDelete, onClose }) => {
  const [saveName, setSaveName] = useState('')
  const names = Object.keys(templates)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -4 }}
      className="absolute right-0 top-8 z-50 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden"
    >
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Templates</span>
          <button onClick={onClose} className="text-slate-300 hover:text-slate-500"><X size={13} /></button>
        </div>
        {/* Save current day */}
        {dayTasks.length > 0 && (
          <form onSubmit={e => { e.preventDefault(); if (saveName.trim()) { onSave(saveName.trim()); setSaveName('') } }}
            className="flex gap-1.5">
            <input
              value={saveName}
              onChange={e => setSaveName(e.target.value)}
              placeholder="Save day as template…"
              className="flex-1 text-xs bg-slate-50 dark:bg-slate-800 rounded-lg px-2 py-1.5 outline-none text-slate-700 dark:text-slate-300 placeholder:text-slate-300 dark:placeholder:text-slate-600"
            />
            <button type="submit"
              className="text-xs px-2 py-1 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium">
              Save
            </button>
          </form>
        )}
      </div>

      {names.length === 0 ? (
        <p className="text-xs text-slate-400 p-3">No templates yet — add tasks to this day and save it.</p>
      ) : (
        <div className="py-1">
          {names.map(name => (
            <div key={name} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{name}</p>
                <p className="text-[10px] text-slate-400">{templates[name].length} tasks</p>
              </div>
              <button
                onClick={() => { onApply(name); onClose() }}
                className="flex items-center gap-1 text-[10px] text-violet-600 hover:text-violet-700 font-medium px-1.5 py-0.5 rounded hover:bg-violet-50 dark:hover:bg-violet-950/30"
                title="Apply to this day"
              >
                <Copy size={11} /> Apply
              </button>
              <button
                onClick={() => onDelete(name)}
                className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-400 transition-opacity"
                title="Delete template"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

// ── Main ─────────────────────────────────────────────────────────────────────

export const WeeklyPlanner: React.FC = () => {
  const { user } = useAuth()
  const { tasks, loading: tasksLoading, createTask, completeTask, deleteTask, templates, saveTemplate, applyTemplate, deleteTemplate } = useTasks()
  const { habits, loading: habitsLoading, createHabit, toggleDate, isCompletedOnDate } = useHabits()

  const [selectedDate, setSelectedDate] = useState(new Date())
  const [weekStart, setWeekStart]       = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [adding, setAdding]             = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)

  const days = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  )

  // Auto-seed default habits on first load
  useEffect(() => {
    if (!habitsLoading && habits.length === 0 && user) {
      DEFAULT_HABITS.forEach(h => createHabit({
        user_id: user.id,
        name: h.name,
        description: null,
        frequency: 'daily',
        target_days: [0, 1, 2, 3, 4, 5, 6],
        color: h.color,
        icon: h.icon,
      }))
    }
  }, [habitsLoading, habits.length, user])

  const dateKey = format(selectedDate, 'yyyy-MM-dd')

  const dayTasks = useMemo(() =>
    tasks
      .filter(t => {
        if (!t.due_date) return false
        const d = parseISO(t.due_date)
        return isValid(d) && isSameDay(d, selectedDate)
      })
      .sort((a, b) => parseTime(a.description).sortKey.localeCompare(parseTime(b.description).sortKey)),
    [tasks, selectedDate]
  )

  const dailyHabits = habits.filter(h => h.frequency === 'daily')

  const handleAddTask = async (title: string, timeFrom: string, timeTo: string) => {
    if (!user) return
    await createTask({
      user_id: user.id,
      title,
      description: buildDesc(timeFrom, timeTo, '') || null,
      status: 'todo',
      priority: 'medium',
      due_date: format(selectedDate, 'yyyy-MM-dd'),
      is_recurring: false,
      recurrence_pattern: null,
      position: 0,
      completed_at: null,
    })
  }

  const goToPrevWeek = () => {
    const prev = subDays(weekStart, 7)
    setWeekStart(prev)
    setSelectedDate(prev)
  }

  const goToNextWeek = () => {
    const next = addDays(weekStart, 7)
    setWeekStart(next)
    setSelectedDate(next)
  }

  const goToToday = () => {
    const today = new Date()
    setWeekStart(startOfWeek(today, { weekStartsOn: 1 }))
    setSelectedDate(today)
  }

  const doneTasks  = dayTasks.filter(t => t.status === 'done').length
  const totalTasks = dayTasks.length
  const doneHabits = dailyHabits.filter(h => isCompletedOnDate(h.id, dateKey)).length

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white dark:bg-slate-950">

      {/* ── Week strip ── */}
      <div className="flex-shrink-0 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 pt-4 pb-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {format(selectedDate, 'EEEE, MMMM d')}
            </h1>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {totalTasks > 0
                ? `${doneTasks}/${totalTasks} tasks · ${doneHabits}/${dailyHabits.length} habits`
                : `${doneHabits}/${dailyHabits.length} habits`}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={goToPrevWeek}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronLeft size={16} />
            </button>
            {!isToday(selectedDate) && (
              <button onClick={goToToday}
                className="text-xs px-2.5 py-1 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 font-medium transition-colors">
                Today
              </button>
            )}
            <button onClick={goToNextWeek}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Day pills */}
        <div className="flex gap-1">
          {days.map(day => {
            const active = isSameDay(day, selectedDate)
            const todayDay = isToday(day)
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={cn(
                  'flex-1 flex flex-col items-center py-2 rounded-t-xl text-center transition-colors border-b-2',
                  active
                    ? 'bg-violet-50 dark:bg-violet-950/30 border-violet-500 text-violet-700 dark:text-violet-300'
                    : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400'
                )}
              >
                <span className="text-[10px] font-semibold tracking-wider uppercase">
                  {format(day, 'EEE')}
                </span>
                <span className={cn(
                  'text-sm font-bold mt-0.5',
                  todayDay && !active && 'text-violet-500'
                )}>
                  {format(day, 'd')}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Day content ── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-6 py-6 space-y-8">

          {/* Schedule */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                Schedule
              </h2>
              <div className="flex items-center gap-2 relative">
                <div className="relative">
                  <button
                    onClick={() => setShowTemplates(v => !v)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium transition-colors"
                  >
                    <Copy size={12} /> Templates
                  </button>
                  <AnimatePresence>
                    {showTemplates && (
                      <TemplatePanel
                        templates={templates}
                        dayTasks={dayTasks}
                        dateKey={dateKey}
                        onSave={name => saveTemplate(name, dayTasks)}
                        onApply={name => applyTemplate(name, dateKey)}
                        onDelete={deleteTemplate}
                        onClose={() => setShowTemplates(false)}
                      />
                    )}
                  </AnimatePresence>
                </div>
                <button
                  onClick={() => setAdding(v => !v)}
                  className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 font-medium transition-colors"
                >
                  <Plus size={13} /> Add task
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {adding && (
                <QuickAddRow
                  onAdd={(title, from, to) => { handleAddTask(title, from, to); setAdding(false) }}
                  onClose={() => setAdding(false)}
                />
              )}
            </AnimatePresence>

            {tasksLoading ? (
              <div className="py-6 flex justify-center">
                <div className="w-4 h-4 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
              </div>
            ) : dayTasks.length === 0 && !adding ? (
              <p className="text-sm text-slate-300 dark:text-slate-600 py-4">
                No tasks for this day — click <strong>Add task</strong> to schedule something.
              </p>
            ) : (
              <AnimatePresence initial={false}>
                {dayTasks.map(task => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onComplete={completeTask}
                    onDelete={deleteTask}
                  />
                ))}
              </AnimatePresence>
            )}
          </section>

          {/* Daily habits */}
          <section>
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              Daily Habits
            </h2>

            {habitsLoading ? (
              <div className="py-4 flex justify-center">
                <div className="w-4 h-4 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
              </div>
            ) : (
              dailyHabits.map(habit => (
                <HabitRow
                  key={habit.id}
                  name={habit.name}
                  icon={habit.icon}
                  color={habit.color}
                  done={isCompletedOnDate(habit.id, dateKey)}
                  onToggle={() => toggleDate(habit.id, dateKey)}
                />
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
