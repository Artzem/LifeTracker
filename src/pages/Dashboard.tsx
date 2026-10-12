import React, { useMemo, useState } from 'react'
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { Header } from '@/components/layout/Header'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/Spinner'
import { Check, ChevronLeft, ChevronRight, Plus, Pencil, Trash2 } from '@/components/ui/Icons'
import { PlanningEntryForm, type PlanningEntryValues } from '@/components/planner/PlanningEntryForm'
import { TASK_STATUSES, TaskStatusSelect } from '@/components/planner/TaskStatusSelect'
import { useTasks } from '@/hooks/useTasks'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/utils/helpers'
import { PRIORITY_CONFIG } from '@/utils/constants'
import { isPlanningEntry, matchesPlanningPeriod, planningDate, planningDetails, sortPlanningEntries, type PlanningScope } from '@/utils/monthlyPlanner'
import { TaskCategoryBadge } from '@/components/tasks/TaskCategoryBadge'
import { TaskFilters } from '@/components/tasks/TaskFilters'
import { DurationCalendar } from '@/components/planner/DurationCalendar'
import { taskCategory } from '@/utils/taskMetadata'
import type { Task, TaskStatus } from '@/types'

const filterLabels = { all: 'All', day: 'Day', week: 'Week', month: 'Month', anytime: 'Anytime' }

export const Dashboard: React.FC = () => {
  const { user } = useAuth()
  const { tasks, loading, error, createTask, updateTask, deleteTask, reload } = useTasks()
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [filter, setFilter] = useState<PlanningScope | 'all'>('all')
  const [showCompleted, setShowCompleted] = useState(true)
  const [overviewPeriod, setOverviewPeriod] = useState<'day' | 'week' | 'month'>('month')
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const [groupBy, setGroupBy] = useState('category')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [editor, setEditor] = useState<{ entry: Task | null; kind: 'task' | 'note' } | null>(null)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const today = format(new Date(), 'yyyy-MM-dd')

  const entries = useMemo(() => tasks.filter(isPlanningEntry).sort(sortPlanningEntries), [tasks])
  const visible = entries.filter(task => {
    if (categoryFilter !== 'all' && taskCategory(task) !== categoryFilter) return false
    if (classFilter !== 'all' && task.class_id !== classFilter) return false
    if (statusFilter !== 'all' && (planningDetails(task)?.kind === 'note' || task.status !== statusFilter)) return false
    if (!showCompleted && task.status === 'done' && planningDetails(task)?.kind !== 'note') return false
    if (search && !`${task.title} ${task.description ?? ''}`.toLowerCase().includes(search.toLowerCase())) return false
    return filter === 'all' || (filter === 'custom' ? (task.duration ?? planningDetails(task)?.scope) === 'custom' : matchesPlanningPeriod(task, filter, selectedDate))
  })
  if (groupBy !== 'none') visible.sort((a,b) => (groupBy === 'class' ? a.class_id ?? taskCategory(a) : taskCategory(a)).localeCompare(groupBy === 'class' ? b.class_id ?? taskCategory(b) : taskCategory(b)))
  const days = useMemo(() => eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  }), [month])
  const monthEntries = entries.filter(t => (categoryFilter === 'all' || taskCategory(t) === categoryFilter) && (classFilter === 'all' || t.class_id === classFilter) && matchesPlanningPeriod(t, 'month', format(month, 'yyyy-MM-dd')))
  const openCount = monthEntries.filter(t => t.status !== 'done' && planningDetails(t)?.kind !== 'note').length
  const noteCount = monthEntries.filter(t => planningDetails(t)?.kind === 'note').length

  const overviewTasks = entries.filter(task => (categoryFilter === 'all' || taskCategory(task) === categoryFilter) && (classFilter === 'all' || task.class_id === classFilter) && planningDetails(task)?.kind !== 'note' && matchesPlanningPeriod(task, overviewPeriod, selectedDate))
  const overviewLabel = overviewPeriod === 'day' ? format(parseISO(selectedDate), 'MMMM d, yyyy')
    : overviewPeriod === 'month' ? format(parseISO(selectedDate), 'MMMM yyyy')
    : `${format(startOfWeek(parseISO(selectedDate), { weekStartsOn: 1 }), 'MMM d')} – ${format(endOfWeek(parseISO(selectedDate), { weekStartsOn: 1 }), 'MMM d, yyyy')}`
  const viewOverview = (period: 'day' | 'week' | 'month', status: TaskStatus | 'all' = 'all') => {
    setOverviewPeriod(period)
    setFilter(period)
    setStatusFilter(status)
    setSearch('')
    setShowCompleted(true)
  }

  const save = async (values: PlanningEntryValues) => {
    if (!user) throw new Error('Please sign in')
    if (editor?.entry) {
      await updateTask(editor.entry.id, values)
    } else {
      await createTask({ ...values, user_id: user.id, is_recurring: false,
        position: tasks.length })
    }
  }
  const act = async (task: Task, action: TaskStatus | 'delete') => {
    setActionError('')
    setBusy(task.id)
    try {
      if (action === 'delete') await deleteTask(task.id)
      else await updateTask(task.id, { status: action, completed_at: action === 'done' ? new Date().toISOString() : null })
    }
    catch { setActionError('Could not update this entry. Please try again.') }
    finally { setBusy(null) }
  }
  const changeMonth = (offset: number) => {
    const next = addMonths(month, offset)
    setMonth(next)
    setSelectedDate(format(next, 'yyyy-MM-dd'))
  }
  const goToday = () => { setSelectedDate(today); setMonth(startOfMonth(new Date())) }

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header title="Monthly planner" description="A little space for your plans, deadlines, and ideas." />
      <div className="mx-auto max-w-[1500px] p-4 sm:p-6">
        {(error || actionError) && <p role="alert" className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 p-3 text-sm text-rose-500">{actionError || error} {error && <button onClick={() => void reload()} className="ml-2 underline">Retry</button>}</p>}
        <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-5 items-start">
          <aside className="card p-4 sm:p-5 space-y-4 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div><h2 className="font-bold text-slate-900 dark:text-slate-100">Tasks & notes</h2><p className="mt-1 text-xs text-slate-400">{format(parseISO(selectedDate), 'EEEE, MMMM d')}</p></div>
              <button onClick={() => setEditor({ entry: null, kind: 'task' })} className="flex items-center gap-1 rounded-xl bg-violet-600 hover:bg-violet-700 px-3 py-2 text-xs font-semibold text-white"><Plus size={13} /> Add task</button>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/70 p-1">
              {(Object.keys(filterLabels) as (keyof typeof filterLabels)[]).map(value => <button key={value} onClick={() => { setFilter(value); setStatusFilter('all'); if (value === 'day' || value === 'week' || value === 'month') setOverviewPeriod(value) }} aria-pressed={filter === value} className={cn('flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold', filter === value ? 'bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-300 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200')}>{filterLabels[value]}</button>)}
            </div>
            <input aria-label="Search tasks and notes" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a task or note…" className="w-full rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-violet-400" />
            <TaskFilters category={categoryFilter} classId={classFilter} onChange={(cat, id) => {setCategoryFilter(cat);setClassFilter(id)}} />
            <label className="flex gap-2 items-center text-xs text-slate-400">Group by<select className="rounded-lg bg-slate-100 dark:bg-slate-800 p-1" value={groupBy} onChange={e => {setGroupBy(e.target.value);setCollapsed(new Set())}}><option value="category">Category</option><option value="class">Class</option><option value="none">None</option></select></label>
            <div className="flex justify-between items-center text-xs">
              <label className="flex items-center gap-2 text-slate-400"><input type="checkbox" checked={showCompleted} onChange={e => setShowCompleted(e.target.checked)} className="accent-violet-600" /> Show completed</label>
              <button onClick={() => setEditor({ entry: null, kind: 'note' })} className="text-violet-600 dark:text-violet-400 font-semibold">+ Add note</button>
            </div>
            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {visible.length === 0 && <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 py-10 px-4 text-center"><p className="text-sm font-medium text-slate-500">Room for your next idea</p><p className="mt-1 text-xs text-slate-400">Add a task or note, or try a different filter.</p></div>}
              {visible.map((task, index) => {
                const group = groupBy === 'class' ? task.class_id ?? taskCategory(task) : taskCategory(task)
                const prior = index > 0 ? (groupBy === 'class' ? visible[index - 1].class_id ?? taskCategory(visible[index - 1]) : taskCategory(visible[index - 1])) : null
                const heading = groupBy !== 'none' && group !== prior
                const hidden = groupBy !== 'none' && collapsed.has(group)

                const details = planningDetails(task)
                const isNote = details?.kind === 'note'
                const done = task.status === 'done' && !isNote
                const date = planningDate(task)
                const overdue = !!date && date < today && !done && !isNote
                return <React.Fragment key={task.id}>{heading && <button aria-expanded={!hidden} onClick={() => setCollapsed(prev => {const next = new Set(prev);next.has(group) ? next.delete(group) : next.add(group);return next})} className="w-full flex justify-between items-center py-2 text-left text-xs font-semibold text-slate-400"><TaskCategoryBadge task={task} hideClass={groupBy === 'category'} /><span>{visible.filter(t => (groupBy === 'class' ? t.class_id ?? taskCategory(t) : taskCategory(t)) === group).length} {hidden ? '▸' : '▾'}</span></button>}{!hidden && <article className={cn('rounded-xl border p-3', isNote ? 'border-amber-200/70 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/10' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900')}>
                  <div className="flex items-start gap-2.5">
                    {!isNote && <button disabled={busy !== null} onClick={() => act(task, done ? 'todo' : 'done')} aria-label={`${done ? 'Reopen' : 'Complete'} ${task.title}`} className={cn('mt-0.5 w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center disabled:opacity-40', done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-violet-500')}>{done && <Check size={10} />}</button>}
                    <button onClick={() => setEditor({ entry: task, kind: isNote ? 'note' : 'task' })} className="min-w-0 flex-1 text-left"><p className={cn('text-sm font-semibold break-words', done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200')}>{task.title}</p>{task.description && <p className="mt-1 text-xs text-slate-400 whitespace-pre-wrap break-words line-clamp-3">{task.description}</p>}</button>
                  </div>
                  <div className="mt-3 flex items-center flex-wrap gap-1.5">
                    <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800', PRIORITY_CONFIG[task.priority].color)}>{PRIORITY_CONFIG[task.priority].label}</span>
                    {!isNote && <TaskCategoryBadge task={task} />}
                    {isNote && <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">Note</span>}
                    <span className="text-[10px] text-slate-400">{({day:'Day',week:'Week',month:'Month',custom:'Custom',anytime:'Anytime'})[task.duration ?? details?.scope ?? (task.due_date ? 'day' : 'anytime')]}{date ? ` · ${format(parseISO(date), 'MMM d')}` : ''}</span>
                    {task.due_date && <span className={cn('text-[10px]', overdue ? 'text-rose-500' : 'text-slate-400')}>{overdue ? 'Overdue' : 'Due'} {format(parseISO(task.due_date), 'MMM d')}</span>}
                    <div className="ml-auto flex items-center gap-1">
                      {!isNote && <TaskStatusSelect title={task.title} value={task.status} disabled={busy !== null} onChange={status => act(task, status)} />}
                      <button onClick={() => setEditor({ entry: task, kind: isNote ? 'note' : 'task' })} aria-label={`Edit ${task.title}`} className="p-1 text-slate-400 hover:text-violet-500"><Pencil size={12} /></button><button disabled={busy !== null} onClick={() => act(task, 'delete')} aria-label={`Delete ${task.title}`} className="p-1 text-slate-400 hover:text-rose-500 disabled:opacity-40"><Trash2 size={12} /></button></div>
                  </div>
                </article>}</React.Fragment>
              })}
            </div>
          </aside>

          <div className="min-w-0 space-y-5">
          <section className="card p-4 sm:p-5" aria-label="Task overview">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div><h2 className="font-bold text-slate-900 dark:text-slate-100">Task overview</h2><p className="mt-1 text-xs text-slate-400">{overviewLabel}</p></div>
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {(['day', 'week', 'month'] as const).map(period => <button key={period} aria-pressed={overviewPeriod === period} onClick={() => viewOverview(period)} className={cn('px-3 py-1.5 rounded-lg text-xs font-semibold capitalize', overviewPeriod === period ? 'bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-300 shadow-sm' : 'text-slate-400')}>{period}</button>)}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TASK_STATUSES.map(status => <button key={status.value} onClick={() => viewOverview(overviewPeriod, status.value)} aria-pressed={filter === overviewPeriod && statusFilter === status.value} className={cn('rounded-xl p-3 text-left border border-transparent transition-colors', status.color, filter === overviewPeriod && statusFilter === status.value && 'ring-2 ring-current')}>
                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold"><span className={cn('w-2 h-2 rounded-full shrink-0', status.dot)} />{status.label}</span>
                <span className="mt-1 block text-2xl font-bold tabular-nums">{overviewTasks.filter(task => task.status === status.value).length}</span>
              </button>)}
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400"><span>Click a status to see its tasks in the left panel.</span><button onClick={() => viewOverview(overviewPeriod)} className="font-semibold text-violet-600 dark:text-violet-400">View all {overviewTasks.length} tasks</button></div>
          </section>
          <section className="card overflow-hidden min-w-0" aria-label="Monthly calendar">
            <div className="flex flex-wrap justify-between items-center gap-3 p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
              <div><h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{format(month, 'MMMM yyyy')}</h2><p className="mt-1 text-xs text-slate-400">{openCount} tasks to do · {noteCount} notes</p></div>
              <div className="flex items-center gap-1"><button aria-label="Previous month" onClick={() => changeMonth(-1)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><ChevronLeft size={16} /></button><button onClick={goToday} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-300">Today</button><button aria-label="Next month" onClick={() => changeMonth(1)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><ChevronRight size={16} /></button></div>
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => <div key={day} className="py-3 text-center text-[10px] font-semibold uppercase tracking-widest text-slate-400">{day}</div>)}</div>
                <DurationCalendar days={days} month={month} selectedDate={selectedDate} entries={entries.filter(t => (categoryFilter === 'all' || taskCategory(t) === categoryFilter) && (classFilter === 'all' || t.class_id === classFilter) && (showCompleted || t.status !== 'done' || planningDetails(t)?.kind === 'note'))} onDay={key => {setSelectedDate(key);viewOverview('day')}} onAdd={key => {setSelectedDate(key);setEditor({entry:null,kind:'task'})}} onEdit={task => setEditor({entry:task,kind:planningDetails(task)?.kind === 'note' ? 'note' : 'task'})} />
              </div>
            </div>
            <p className="p-4 text-[11px] text-slate-400">Click a day to see its plans. Colored bars show the full scheduled duration. Click a bar to edit or complete a task.</p>
          </section>
          </div>
        </div>
      </div>
      <Modal open={!!editor} onClose={() => setEditor(null)} title={editor?.entry ? 'Edit entry' : editor?.kind === 'note' ? 'New note' : 'New task'}>
        {editor && <PlanningEntryForm entry={editor.entry} initialKind={editor.kind} selectedDate={selectedDate} onSave={save} onClose={() => setEditor(null)} />}
      </Modal>
    </div>
  )
}
