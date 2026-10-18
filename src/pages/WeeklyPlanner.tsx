import { TaskCategoryBadge } from '@/components/tasks/TaskCategoryBadge'
import { TaskFilters } from '@/components/tasks/TaskFilters'
import { TaskCategoryFields, TaskClassificationForm, useCourseInference } from '@/components/tasks/TaskCategoryFields'
import { DurationCalendar } from '@/components/planner/DurationCalendar'
import { PlanningEntryForm, type PlanningEntryValues } from '@/components/planner/PlanningEntryForm'
import { Modal } from '@/components/ui/Modal'
import { isPlanningEntry, matchesPlanningPeriod } from '@/utils/monthlyPlanner'
import { taskCategory, taskColor, taskClass, matchesTaskFilters } from '@/utils/taskMetadata'
import { useClasses } from '@/context/ClassesContext'
import React, { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'
import {
  format, addDays, subDays, startOfWeek, isToday,
  parseISO, isValid, isSameDay, startOfMonth, endOfMonth, endOfWeek, eachDayOfInterval, addMonths, subMonths,
} from 'date-fns'
import { useTasks } from '@/hooks/useTasks'
import { useAuth } from '@/context/AuthContext'
import { ChevronLeft, ChevronRight, Plus, Check, X, Copy, Trash2, Pencil, GripVertical } from '@/components/ui/Icons'
import { TimeScrollInput } from '@/components/ui/TimeScrollInput'
import { TASK_CATEGORIES } from '@/constants/taskCategories'
import { cn } from '@/utils/helpers'
import { LeetCodeSessionCard } from '@/components/planner/LeetCodeSessionCard'
import { ReactSessionCard } from '@/components/planner/ReactSessionCard'
import { getCurrentReactTopicTitle } from '@/services/reactSessionService'
import { getCurrentDCTitle } from '@/services/dataCampService'
import { DataCampCard } from '@/components/planner/DataCampCard'
import type { Task } from '@/types'
import HourlyLog from './HourlyLog.tsx'

function isLeetCodeTask(task: Task): boolean {
  return task.recurrence_pattern === 'category:leetcode' || /leetcode/i.test(task.title)
}

function isReactTask(task: Task): boolean {
  return task.recurrence_pattern === 'category:react' || /\breact\b/i.test(task.title)
}

function isDataCampTask(task: Task): boolean {
  return task.recurrence_pattern === 'category:datacamp' || /datacamp/i.test(task.title)
}

// ── Time helpers ──────────────────────────────────────────────────────────────

function to12(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const dh = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${dh}:${m.toString().padStart(2, '0')} ${ampm}`
}

function parseTime(desc: string | null): {
  display: string | null; sortKey: string; notes: string
  rawFrom: string; rawTo: string
} {
  const empty = { display: null, sortKey: '99:99', notes: '', rawFrom: '', rawTo: '' }
  if (!desc) return empty
  const range = desc.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})\n?(.*)$/s)
  if (range) return {
    display: `${to12(range[1])} – ${to12(range[2])}`,
    sortKey: range[1].padStart(5, '0'),
    notes: range[3].trim(),
    rawFrom: range[1], rawTo: range[2],
  }
  const single = desc.match(/^(\d{1,2}:\d{2})\n?(.*)$/s)
  if (single) return {
    display: to12(single[1]),
    sortKey: single[1].padStart(5, '0'),
    notes: single[2].trim(),
    rawFrom: single[1], rawTo: '',
  }
  return { ...empty, notes: desc }
}

function buildDesc(from: string, to: string, notes: string): string {
  const parts: string[] = []
  if (from) parts.push(to ? `${from} - ${to}` : from)
  if (notes) parts.push(notes)
  return parts.join('\n')
}


// ── Task row ──────────────────────────────────────────────────────────────────

function categoryFromPattern(pattern: string | null): string {
  if (pattern?.startsWith('category:')) return pattern.slice('category:'.length)
  return ''
}

const TaskRow: React.FC<{
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, title: string, from: string, to: string, category: string | null, notes: string, metadata?: Partial<Task>) => void
  getAutoTitle?: (category: string) => string | null
}> = ({ task, onToggle, onDelete, onUpdate, getAutoTitle }) => {
  const { classes } = useClasses()
  const [editing, setEditing]   = useState(false)
  const { display, notes: taskNotes, rawFrom, rawTo } = parseTime(task.description)
  const [title, setTitle]       = useState(task.title)
  const [from, setFrom]         = useState(rawFrom)
  const [to, setTo]             = useState(rawTo)
  const [editNotes, setEditNotes] = useState(taskNotes)
  const [category, setCategory] = useState(() => categoryFromPattern(task.recurrence_pattern))
  const [mainCategory, setMainCategory] = useState(taskCategory(task, classes))
  const [classId, setClassId] = useState(taskClass(task, classes)?.id ?? null)
  const [pickedCategory, setPickedCategory] = useState(false)
  useCourseInference(title, mainCategory, pickedCategory, setMainCategory, setClassId)
  const color = taskColor(task, classes)
  const done = task.status === 'done'

  const openEdit = () => {
    setTitle(task.title)
    setFrom(rawFrom)
    setTo(rawTo)
    setEditNotes(taskNotes)
    setCategory(categoryFromPattern(task.recurrence_pattern))
    setMainCategory(taskCategory(task, classes));setClassId(taskClass(task, classes)?.id ?? null)
    setEditing(true)
  }

  const handleCategoryChange = (cat: string) => {
    setCategory(cat)
    const auto = cat ? getAutoTitle?.(cat) : null
    if (auto) setTitle(auto)
  }

  const save = () => {
    onUpdate(task.id, title.trim() || task.title, from, to, category || null, editNotes, {category:mainCategory, class_id:classId, is_academic:mainCategory === 'academic'})
    setEditing(false)
  }

  if (editing) return (
    <motion.div layout className="py-2.5 px-1 border-b border-violet-200 dark:border-violet-800/40 space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700 flex-shrink-0" />
        <input autoFocus value={title} onChange={e => setTitle(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
          className="flex-1 text-sm bg-transparent outline-none text-slate-800 dark:text-slate-200 border-b border-violet-300 dark:border-violet-700 pb-0.5 min-w-0" />
        <button onClick={() => setEditing(false)} className="text-slate-300 hover:text-slate-500 flex-shrink-0"><X size={13} /></button>
      </div>
      <TaskCategoryFields category={mainCategory} classId={classId} onChange={(cat,id) => {setPickedCategory(true);setMainCategory(cat);setClassId(id)}} />
      <div className="pl-7">
        <input value={editNotes} onChange={e => setEditNotes(e.target.value)}
          placeholder="Notes (optional)…"
          className="w-full text-xs bg-transparent outline-none text-slate-500 dark:text-slate-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 min-w-0" />
      </div>
      <div className="flex items-center gap-1.5 pl-7 flex-wrap">
        <select value={category} onChange={e => handleCategoryChange(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 rounded px-1.5 py-1 outline-none text-slate-500 dark:text-slate-400 border-0 cursor-pointer">
          {TASK_CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <TimeScrollInput value={from} onChange={setFrom} />
        <span className="text-slate-300 text-xs">–</span>
        <TimeScrollInput value={to} onChange={setTo} />
        <button onClick={save} className="text-xs px-2 py-1 bg-violet-600 text-white rounded font-medium hover:bg-violet-700 ml-auto">Save</button>
      </div>
    </motion.div>
  )

  return (
    <motion.div layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className="group flex items-center gap-3 py-2.5 px-2 border-l-4 border-b border-slate-100 dark:border-slate-800/60 last:border-b-0"
      style={{ borderLeftColor: color, backgroundColor: `${color}0c` }}
    >
      <button onClick={() => onToggle(task.id)}
        className={cn(
          'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
          done ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-400' : 'border-slate-300 dark:border-slate-600 hover:border-violet-500 hover:scale-110'
        )}>
        {done && <Check size={10} className="text-white" />}
      </button>

      {display && (
        <span className={cn('text-xs font-mono text-slate-400 dark:text-slate-500 w-28 sm:w-36 flex-shrink-0 tabular-nums', done && 'line-through opacity-40')}>
          {display}
        </span>
      )}

      <span className={cn('flex-1 text-sm text-slate-800 dark:text-slate-200', done && 'line-through text-slate-400 dark:text-slate-500')}>
        {task.title}
        <span className="block mt-1"><TaskCategoryBadge task={task} /></span>
        {taskNotes ? <span className="text-slate-400 text-xs ml-2">— {taskNotes}</span> : null}
      </span>

      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button onClick={openEdit} className="p-1 rounded text-slate-300 hover:text-violet-500">
          <Pencil size={12} />
        </button>
        <button onClick={() => onDelete(task.id)} className="p-1 rounded text-slate-300 hover:text-rose-400">
          <X size={12} />
        </button>
      </div>
    </motion.div>
  )
}

// ── Quick add ─────────────────────────────────────────────────────────────────

// ── Quick add ─────────────────────────────────────────────────────────────────

const QuickAddRow: React.FC<{
  onAdd: (title: string, from: string, to: string, category: string | null, notes: string, metadata?: Partial<Task>) => void
  onClose: () => void
  getAutoTitle?: (category: string) => string | null
}> = ({ onAdd, onClose, getAutoTitle }) => {
  const [mainCategory, setMainCategory] = useState<import('@/types').TaskCategory>('other')
  const [classId, setClassId] = useState<string | null>(null)
  const [pickedCategory, setPickedCategory] = useState(false)
  const [title, setTitle]       = useState('')
  const [from, setFrom]         = useState('')
  const [to, setTo]             = useState('')
  const [category, setCategory] = useState('')
  const [notes, setNotes]       = useState('')
  useCourseInference(title, mainCategory, pickedCategory, setMainCategory, setClassId)

  const handleCategoryChange = (cat: string) => {
    setCategory(cat)
    const auto = cat ? getAutoTitle?.(cat) : null
    if (auto) setTitle(auto)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim(), from, to, category || null, notes, {category:mainCategory,class_id:classId,is_academic:mainCategory === 'academic'})
    setTitle(''); setFrom(''); setTo(''); setCategory(''); setNotes('')
  }
  return (
    <motion.form initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
      onSubmit={submit}
      noValidate
      className="py-2.5 px-1 border-b border-violet-200 dark:border-violet-800/50 space-y-1.5"
    >
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700 flex-shrink-0" />
        <input autoFocus value={title} onChange={e => setTitle(e.target.value)}
          placeholder="Task name…" onKeyDown={e => e.key === 'Escape' && onClose()}
          className="flex-1 text-sm bg-transparent outline-none text-slate-800 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600 min-w-0" />
        <button type="button" onClick={onClose} className="text-slate-300 hover:text-slate-500 flex-shrink-0"><X size={14} /></button>
      </div>
      <TaskCategoryFields category={mainCategory} classId={classId} onChange={(cat,id) => {setPickedCategory(true);setMainCategory(cat);setClassId(id)}} />
      <div className="pl-7">
        <input value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Notes (optional)…"
          className="w-full text-xs bg-transparent outline-none text-slate-500 dark:text-slate-400 placeholder:text-slate-300 dark:placeholder:text-slate-600 min-w-0" />
      </div>
      <div className="flex items-center gap-1.5 pl-7 flex-wrap">
        <select value={category} onChange={e => handleCategoryChange(e.target.value)}
          className="text-xs bg-slate-50 dark:bg-slate-800 rounded px-1.5 py-1 outline-none text-slate-500 dark:text-slate-400 border-0 cursor-pointer">
          {TASK_CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <TimeScrollInput value={from} onChange={setFrom} />
        <span className="text-slate-300 text-xs">–</span>
        <TimeScrollInput value={to} onChange={setTo} />
        <button type="submit" className="text-xs px-2.5 py-1 rounded-lg bg-violet-600 text-white hover:bg-violet-700 font-medium ml-auto">Add</button>
      </div>
    </motion.form>
  )
}

// ── Template panel ────────────────────────────────────────────────────────────

const TemplatePanel: React.FC<{
  templates: Record<string, Task[]>; dayTasks: Task[]
  onSave: (name: string) => void; onApply: (name: string) => void
  onDelete: (name: string) => void; onClose: () => void
}> = ({ templates, dayTasks, onSave, onApply, onDelete, onClose }) => {
  const [saveName, setSaveName] = useState('')
  const names = Object.keys(templates)
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: -4 }}
      className="absolute right-0 top-8 z-50 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden"
    >
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Templates</span>
          <button onClick={onClose} className="text-slate-300 hover:text-slate-500"><X size={13} /></button>
        </div>
        {dayTasks.length > 0 && (
          <form onSubmit={e => { e.preventDefault(); if (saveName.trim()) { onSave(saveName.trim()); setSaveName('') } }} className="flex gap-1.5">
            <input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Save day as template…"
              className="flex-1 text-xs bg-slate-50 dark:bg-slate-800 rounded-lg px-2 py-1.5 outline-none text-slate-700 dark:text-slate-300 placeholder:text-slate-300 dark:placeholder:text-slate-600" />
            <button type="submit" className="text-xs px-2 py-1 bg-violet-600 text-white rounded-lg hover:bg-violet-700 font-medium">Save</button>
          </form>
        )}
      </div>
      {names.length === 0
        ? <p className="text-xs text-slate-400 p-3">No templates yet.</p>
        : <div className="py-1">{names.map(name => (
          <div key={name} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{name}</p>
              <p className="text-[10px] text-slate-400">{templates[name].length} tasks</p>
            </div>
            <button onClick={() => { onApply(name); onClose() }}
              className="flex items-center gap-1 text-[10px] text-violet-600 hover:text-violet-700 font-medium px-1.5 py-0.5 rounded hover:bg-violet-50 dark:hover:bg-violet-950/30">
              <Copy size={11} /> Apply
            </button>
            <button onClick={() => onDelete(name)} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-400 transition-opacity">
              <Trash2 size={12} />
            </button>
          </div>
        ))}</div>
      }
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export const WeeklyPlanner: React.FC = () => {
  const { classes } = useClasses()
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('week')
  const { user } = useAuth()
  const {
    tasks, loading: tasksLoading, error: tasksError,
    createTask, updateTask, deleteTask, toggleTask, clearDay, shiftSchedule,
    reorderTasks, templates, saveTemplate, applyTemplate, deleteTemplate,
  } = useTasks()

  const [classificationEditor, setClassificationEditor] = useState<Task | null>(null)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [planEditor, setPlanEditor] = useState<{task:Task | null} | null>(null)
  const [actionError, setActionError] = useState('')
  const matchesCategory = (t: Task) => matchesTaskFilters(t, categoryFilter, classFilter, classes)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const weekStart = useMemo(() => startOfWeek(selectedDate, { weekStartsOn: 1 }), [selectedDate])
  const [adding, setAdding]             = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [shifting, setShifting]           = useState(false)
  const [insertingAfter, setInsertingAfter] = useState<number | null>(null)
  const [dragging, setDragging]             = useState(false)

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])


  const calendarDays = useMemo(() => calendarView === 'week' ? days : eachDayOfInterval({
    start: startOfWeek(startOfMonth(selectedDate), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(selectedDate), { weekStartsOn: 1 }),
  }), [calendarView, days, selectedDate])
  const calendarEntries = tasks.filter(t => !t.recurrence_pattern?.startsWith('template:') && matchesCategory(t))
  const navigateCalendar = (direction: number) => setSelectedDate(date => calendarView === 'month'
    ? direction > 0 ? addMonths(date, 1) : subMonths(date, 1)
    : addDays(date, direction * 7))
  const dateKey = format(selectedDate, 'yyyy-MM-dd')

  const dayTasks = useMemo(() =>
    tasks
      .filter(t => {
        if (!matchesCategory(t)) return false
        if (!t.due_date || t.recurrence_pattern?.startsWith('template:') || t.recurrence_pattern?.startsWith('planner:')) return false
        const d = parseISO(t.due_date)
        return isValid(d) && isSameDay(d, selectedDate)
      })
      .sort((a, b) => {
        const aTime = parseTime(a.description)
        const bTime = parseTime(b.description)
        const aHasTime = aTime.rawFrom !== ''
        const bHasTime = bTime.rawFrom !== ''
        if (aHasTime && bHasTime) return aTime.sortKey.localeCompare(bTime.sortKey)
        if (aHasTime) return -1
        if (bHasTime) return 1
        return a.position - b.position
      }),
    [tasks, selectedDate, categoryFilter, classFilter, classes]
  )


  const handleAddTask = async (title: string, from: string, to: string, category: string | null = null, notes = '', metadata: Partial<Task> = {}) => {
    if (!user) return
    const maxPos = dayTasks.length > 0 ? Math.max(...dayTasks.map(t => t.position)) + 1 : 0
    await createTask({
      ...metadata, user_id: user.id, title,
      description: buildDesc(from, to, notes) || null,
      status: 'todo', priority: 'medium',
      due_date: dateKey, is_recurring: false,
      recurrence_pattern: category ? `category:${category}` : null,
      position: maxPos, completed_at: null,
    })
  }

  const handleInsertAt = async (afterIndex: number, title: string, from: string, to: string, category: string | null, notes = '', metadata: Partial<Task> = {}) => {
    if (!user) return
    const prev = dayTasks[afterIndex]
    const next = dayTasks[afterIndex + 1]
    const pos  = next ? (prev.position + next.position) / 2 : prev.position + 1
    await createTask({
      ...metadata, user_id: user.id, title,
      description: buildDesc(from, to, notes) || null,
      status: 'todo', priority: 'medium',
      due_date: dateKey, is_recurring: false,
      recurrence_pattern: category ? `category:${category}` : null,
      position: pos, completed_at: null,
    })
    setInsertingAfter(null)
  }

  const getAutoTitle = (category: string): string | null => {
    if (category === 'react' && user) return getCurrentReactTopicTitle(user.id)
    if (category === 'datacamp' && user) return getCurrentDCTitle(user.id)
    if (category === 'spiritual') return 'Bible & Pray'
    return null
  }

  const handleDragEnd = (result: DropResult) => {
    setDragging(false)
    if (!result.destination || result.destination.index === result.source.index) return
    const reordered = [...dayTasks]
    const [moved] = reordered.splice(result.source.index, 1)
    reordered.splice(result.destination.index, 0, moved)
    reorderTasks(reordered)
  }

  const handleUpdateTask = async (id: string, title: string, from: string, to: string, category: string | null, notes = '', metadata: Partial<Task> = {}) => {
    await updateTask(id, {
      ...metadata, title,
      description: buildDesc(from, to, notes) || null,
      recurrence_pattern: category ? `category:${category}` : null,
    })
  }

  const handleShift = async (mins: number) => {
    setShifting(true)
    await shiftSchedule(dateKey, mins)
    setShifting(false)
  }

  const doneTasks  = dayTasks.filter(t => t.status === 'done').length
  const totalTasks = dayTasks.length
  const hasTimed   = dayTasks.some(t => parseTime(t.description).rawFrom !== '')

  return (
    <div className="flex flex-col min-h-full bg-white dark:bg-slate-950">

      <section className="card m-4 sm:m-6 p-4 space-y-3">
        {(tasksError || actionError) && <p role="alert" className="text-sm text-rose-500">{actionError || tasksError}</p>}
        {tasksLoading && <p role="status" className="text-sm text-slate-400">Loading tasks…</p>}
        <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold text-slate-800 dark:text-slate-100">{calendarView === 'month' ? 'Monthly schedule' : 'Weekly schedule'}</h2><button className="text-sm font-semibold text-violet-400" disabled={tasksLoading} onClick={() => setPlanEditor({task:null})}>+ Add planned task</button></div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1" role="group" aria-label="Calendar view">
            {(['week', 'month'] as const).map(view => <button key={view} aria-pressed={calendarView === view} onClick={() => setCalendarView(view)} className={cn('rounded-md px-3 py-1.5 text-xs font-semibold capitalize', calendarView === view ? 'bg-white dark:bg-slate-700 text-violet-500 shadow-sm' : 'text-slate-500')}>{view}</button>)}
          </div>
          <div className="flex items-center gap-2">
            <button aria-label={`Previous ${calendarView}`} onClick={() => navigateCalendar(-1)} className="p-1.5 text-slate-400"><ChevronLeft size={16} /></button>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{format(selectedDate, 'MMMM yyyy')}</span>
            <button onClick={() => setSelectedDate(new Date())} className="text-xs text-violet-500">Today</button>
            <button aria-label={`Next ${calendarView}`} onClick={() => navigateCalendar(1)} className="p-1.5 text-slate-400"><ChevronRight size={16} /></button>
          </div>
        </div>
        <TaskFilters category={categoryFilter} classId={classFilter} onChange={(cat,id) => {setCategoryFilter(cat);setClassFilter(id)}} />
        <div className="overflow-x-auto"><div className="min-w-[560px]"><div className="grid grid-cols-7 text-center text-xs text-slate-400">{days.map(day => <span key={format(day,'yyyy-MM-dd')}>{format(day,'EEE')}</span>)}</div><DurationCalendar days={calendarDays} month={selectedDate} selectedDate={dateKey} entries={calendarEntries} onDay={key => setSelectedDate(parseISO(key))} onAdd={key => {setSelectedDate(parseISO(key));setPlanEditor({task:null})}} onEdit={task => { setSelectedDate(parseISO(task.due_date ?? dateKey)); if (isPlanningEntry(task)) setPlanEditor({task}); else setClassificationEditor(task) }} /></div></div>
        <div className="space-y-2">{tasks.filter(t => isPlanningEntry(t) && matchesCategory(t) && matchesPlanningPeriod(t,'day',dateKey)).map(task => <button key={task.id} onClick={() => setPlanEditor({task})} className="flex w-full items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/50 p-2 text-left text-sm text-slate-700 dark:text-slate-200"><span className={task.status === 'done' ? 'line-through opacity-50' : ''}>{task.title}</span><TaskCategoryBadge task={task} /></button>)}</div>
      </section>
      <Modal open={!!planEditor} onClose={() => setPlanEditor(null)} title={planEditor?.task ? 'Edit task' : 'New task'}>{planEditor && <PlanningEntryForm entry={planEditor.task} selectedDate={dateKey} initialKind="task" onClose={() => setPlanEditor(null)} onSave={async (values:PlanningEntryValues) => {if(!user)throw new Error('Please sign in');if(planEditor.task)await updateTask(planEditor.task.id,values);else await createTask({...values,user_id:user.id,is_recurring:false,position:tasks.length})}} />}</Modal>
      <Modal open={!!classificationEditor} onClose={() => setClassificationEditor(null)} title="Edit task category">{classificationEditor && <TaskClassificationForm task={classificationEditor} onClose={() => setClassificationEditor(null)} onSave={async patch => {await updateTask(classificationEditor.id,patch)}} />}</Modal>
      {/* ── Week strip ── */}
      <div className="flex-shrink-0 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 pt-3 sm:pt-4 pb-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {format(selectedDate, 'EEEE, MMMM d')}
            </h1>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {`${doneTasks}/${totalTasks} tasks`}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => { const p = subDays(weekStart, 7); setSelectedDate(p) }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronLeft size={16} />
            </button>
            {!isToday(selectedDate) && (
              <button onClick={() => { setSelectedDate(new Date()) }}
                className="text-xs px-2.5 py-1 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 font-medium transition-colors">
                Today
              </button>
            )}
            <button onClick={() => { const n = addDays(weekStart, 7); setSelectedDate(n) }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="flex gap-1">
          {days.map(day => {
            const active   = isSameDay(day, selectedDate)
            const todayDay = isToday(day)
            return (
              <button key={day.toISOString()} onClick={() => setSelectedDate(day)}
                className={cn(
                  'flex-1 flex flex-col items-center py-2 rounded-t-xl text-center transition-colors border-b-2',
                  active ? 'bg-violet-50 dark:bg-violet-950/30 border-violet-500 text-violet-700 dark:text-violet-300'
                         : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400'
                )}>
                <span className="text-[10px] font-semibold tracking-wider uppercase">{format(day, 'EEE')}</span>
                <span className={cn('text-sm font-bold mt-0.5', todayDay && !active && 'text-violet-500')}>{format(day, 'd')}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Day content ── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">

          {/* Todo tasks - Left column */}
          <div className="lg:col-span-1">
            <section>
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">To Do</h2>
              {tasksLoading ? (
                <div className="py-6 flex justify-center">
                  <div className="w-4 h-4 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
                </div>
              ) : (
                <div className="space-y-2">
                  {dayTasks.filter(t => !parseTime(t.description).rawFrom).length === 0 && !adding ? (
                    <p className="text-sm text-slate-300 dark:text-slate-600 py-4">
                      No to-do tasks yet.
                    </p>
                  ) : (
                    dayTasks.filter(t => !parseTime(t.description).rawFrom).map((task) => (
                      <div key={task.id} className="flex items-start gap-2 p-2 rounded-lg border-l-4 hover:bg-slate-50 dark:hover:bg-slate-800/30" style={{ borderLeftColor: taskColor(task, classes) }}>
                        <button onClick={() => toggleTask(task.id)}
                          className={cn(
                            'w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all mt-0.5',
                            task.status === 'done' ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 dark:border-slate-600'
                          )}>
                          {task.status === 'done' && <Check size={9} className="text-white" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-sm text-slate-800 dark:text-slate-200', task.status === 'done' && 'line-through text-slate-400 dark:text-slate-500')}>
                            {task.title}
                          </p>
                          <TaskCategoryBadge task={task} />
                        </div>
                        <button onClick={() => deleteTask(task.id)} className="p-1 text-slate-300 hover:text-rose-400 flex-shrink-0">
                          <X size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Schedule and hourly log - Right columns */}
          <div className="lg:col-span-2 space-y-6 sm:space-y-8">

          {/* Schedule */}
          <section>
            <div className="flex items-start justify-between mb-3 gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 pt-0.5">Schedule</h2>
              <div className="flex items-center flex-wrap justify-end gap-x-3 gap-y-1.5">

                {/* Shift schedule */}
                {hasTimed && (
                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <span className="mr-0.5">Shift</span>
                    {([-60, -30, 30, 60] as const).map(m => (
                      <button key={m} onClick={() => handleShift(m)} disabled={shifting}
                        className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-violet-100 dark:hover:bg-violet-900/30 hover:text-violet-600 transition-colors font-mono disabled:opacity-40">
                        {m > 0 ? `+${m < 60 ? m + 'm' : '1h'}` : `${m > -60 ? m + 'm' : '-1h'}`}
                      </button>
                    ))}
                  </div>
                )}

                {/* Templates */}
                <div className="relative">
                  <button onClick={() => setShowTemplates(v => !v)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium transition-colors">
                    <Copy size={12} /> Templates
                  </button>
                  <AnimatePresence>
                    {showTemplates && (
                      <TemplatePanel
                        templates={templates} dayTasks={dayTasks}
                        onSave={name => saveTemplate(name, dayTasks)}
                        onApply={name => applyTemplate(name, dateKey)}
                        onDelete={deleteTemplate}
                        onClose={() => setShowTemplates(false)}
                      />
                    )}
                  </AnimatePresence>
                </div>

                {/* Clear day */}
                {dayTasks.length > 0 && (
                  <button onClick={() => { if (confirm('Clear all tasks for this day?')) clearDay(dateKey) }}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-500 transition-colors">
                    <Trash2 size={12} /> Clear
                  </button>
                )}

                {/* Add task */}
                <button onClick={() => setAdding(v => !v)}
                  className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 font-medium transition-colors">
                  <Plus size={13} /> Add
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {adding && (
                <QuickAddRow
                  onAdd={(title, from, to, category, notes, metadata) => { handleAddTask(title, from, to, category, notes, metadata).catch(() => setActionError('Could not add task. Please try again.')); setAdding(false) }}
                  onClose={() => setAdding(false)}
                  getAutoTitle={getAutoTitle}
                />
              )}
            </AnimatePresence>

            {tasksLoading ? (
              <div className="py-6 flex justify-center">
                <div className="w-4 h-4 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
              </div>
            ) : dayTasks.length === 0 && !adding ? (
              <p className="text-sm text-slate-300 dark:text-slate-600 py-4">
                No tasks — click <strong>Add</strong> to schedule something.
              </p>
            ) : (
              <DragDropContext
                onDragStart={() => { setDragging(true); setInsertingAfter(null) }}
                onDragEnd={handleDragEnd}
              >
                <Droppable droppableId="day-tasks">
                  {(droppableProvided) => (
                    <div ref={droppableProvided.innerRef} {...droppableProvided.droppableProps}>
                      {dayTasks.map((task, index) => (
                        <React.Fragment key={task.id}>
                          <Draggable draggableId={task.id} index={index}>
                            {(dragProvided, snapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                className={cn(
                                  'group/drag flex items-stretch',
                                  snapshot.isDragging && 'shadow-lg rounded-xl bg-white dark:bg-slate-900 opacity-95'
                                )}
                              >
                                {/* Drag grip */}
                                <div
                                  {...dragProvided.dragHandleProps}
                                  className="flex items-center justify-center w-4 flex-shrink-0 opacity-0 group-hover/drag:opacity-100 cursor-grab active:cursor-grabbing text-slate-200 dark:text-slate-700 hover:text-slate-400 dark:hover:text-slate-500 transition-opacity"
                                >
                                  <GripVertical size={13} />
                                </div>
                                {/* Task content */}
                                <div className="flex-1 min-w-0">
                                  {(isLeetCodeTask(task) || isReactTask(task) || isDataCampTask(task)) && <button aria-label={`Edit category for ${task.title}`} onClick={() => setClassificationEditor(task)} className="flex items-center gap-1 text-xs text-violet-400"><TaskCategoryBadge task={task} /> Edit</button>}
                                  {isLeetCodeTask(task) ? (
                                    <LeetCodeSessionCard task={task} onToggle={toggleTask} onDelete={deleteTask} onUpdate={(id, from, to, title, cat) => handleUpdateTask(id, title ?? task.title, from, to, cat !== undefined ? cat : categoryFromPattern(task.recurrence_pattern), parseTime(task.description).notes)} date={selectedDate} />
                                  ) : isReactTask(task) ? (
                                    <ReactSessionCard task={task} onToggle={toggleTask} onDelete={deleteTask} onUpdate={(id, from, to, title, cat) => handleUpdateTask(id, title ?? task.title, from, to, cat !== undefined ? cat : categoryFromPattern(task.recurrence_pattern), parseTime(task.description).notes)} date={selectedDate} />
                                  ) : isDataCampTask(task) ? (
                                    <DataCampCard task={task} onToggle={toggleTask} onDelete={deleteTask} onUpdate={(id, from, to, title, cat) => handleUpdateTask(id, title ?? task.title, from, to, cat !== undefined ? cat : categoryFromPattern(task.recurrence_pattern), parseTime(task.description).notes)} date={selectedDate} />
                                  ) : (
                                    <TaskRow
                                      task={task}
                                      onToggle={toggleTask}
                                      onDelete={deleteTask}
                                      onUpdate={(id, title, from, to, category, notes, metadata) => handleUpdateTask(id, title, from, to, category, notes, metadata).catch(() => setActionError('Could not update task. Please try again.'))}
                                      getAutoTitle={getAutoTitle}
                                    />
                                  )}
                                </div>
                              </div>
                            )}
                          </Draggable>

                          {/* Insert gap between tasks */}
                          {!dragging && (
                            insertingAfter === index ? (
                              <QuickAddRow
                                onAdd={(title, from, to, category, notes, metadata) => handleInsertAt(index, title, from, to, category, notes, metadata).catch(() => setActionError('Could not add task. Please try again.'))}
                                onClose={() => setInsertingAfter(null)}
                                getAutoTitle={getAutoTitle}
                              />
                            ) : (
                              <div
                                className="group/gap h-3 flex items-center cursor-pointer relative pl-4"
                                onClick={() => setInsertingAfter(index)}
                              >
                                <div className="w-full h-px bg-transparent group-hover/gap:bg-violet-200 dark:group-hover/gap:bg-violet-800/40 transition-colors" />
                                <div className="absolute left-4 flex items-center gap-1 opacity-0 group-hover/gap:opacity-100 transition-opacity">
                                  <div className="w-3 h-3 rounded-full bg-violet-500 flex items-center justify-center">
                                    <Plus size={8} className="text-white" />
                                  </div>
                                  <span className="text-[10px] text-violet-500 font-medium">insert here</span>
                                </div>
                              </div>
                            )
                          )}
                        </React.Fragment>
                      ))}
                      {droppableProvided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            )}
          </section>

          {/* Hourly log */}
          <section>
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Hourly Log</h2>
            <HourlyLog date={dateKey} />
          </section>

          </div>
        </div>
      </div>
    </div>
  )
}
