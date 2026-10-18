import React, { useState } from 'react'
import { endOfMonth, endOfWeek, format, parseISO } from 'date-fns'
import { TaskCategoryFields, useCourseInference } from '@/components/tasks/TaskCategoryFields'
import { useClasses } from '@/context/ClassesContext'
import { taskCategory, taskClass } from '@/utils/taskMetadata'
import type { Priority, Task, TaskCategory, TaskStatus } from '@/types'
import { planningDetails, planningRange, type PlanningDetails, type PlanningScope } from '@/utils/monthlyPlanner'
import { cn } from '@/utils/helpers'

export interface PlanningEntryValues {
  category: TaskCategory
  class_id: string | null
  start_date: string | null
  duration: PlanningScope
  status: TaskStatus
  completed_at: string | null
  is_academic: boolean
  title: string
  description: string | null
  priority: Priority
  due_date: string | null
  recurrence_pattern: string
}

const field = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-violet-400'

export const PlanningEntryForm: React.FC<{
  entry: Task | null
  selectedDate: string
  initialKind: 'task' | 'note'
  onSave: (values: PlanningEntryValues) => Promise<void>
  onClose: () => void
}> = ({ entry, selectedDate, initialKind, onSave, onClose }) => {
  const details = entry ? planningDetails(entry) : null
  const { classes } = useClasses()
  // taskCategory() needs the user's own classes; with the defaults it used to
  // read a class as unknown and save the task as Other.
  const [category, setCategory] = useState<TaskCategory>(entry ? taskCategory(entry, classes) : 'other')
  const [classId, setClassId] = useState(entry?.class_id ?? (entry ? taskClass(entry, classes)?.id ?? null : null))
  const [pickedCategory, setPickedCategory] = useState(false)
  const [status, setStatus] = useState<TaskStatus>(entry?.status ?? 'todo')
  const [kind, setKind] = useState(details?.kind ?? initialKind)
  const [title, setTitle] = useState(entry?.title ?? '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [priority, setPriority] = useState<Priority>(entry?.priority ?? 'medium')
  const [scope, setScope] = useState<PlanningScope>(entry?.duration ?? details?.scope ?? (entry && !entry.due_date ? 'anytime' : 'day'))
  const [anchor, setAnchor] = useState((entry ? planningRange(entry)?.start : null) ?? entry?.start_date ?? details?.anchor ?? entry?.due_date ?? selectedDate)
  const [deadline, setDeadline] = useState(entry?.due_date ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useCourseInference(title, category, pickedCategory, setCategory, setClassId)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim() || saving) return
    if (kind === 'task' && scope !== 'anytime' && deadline && deadline < anchor) { setError('Deadline must be on or after the start date.'); return }
    if (kind === 'task' && scope === 'day' && deadline && deadline !== anchor) { setError('Choose Week, Month, or Custom for a task spanning multiple days.'); return }
    if (kind === 'task' && scope === 'custom' && !deadline) { setError('Choose a deadline for a custom duration.'); return }
    setSaving(true)
    setError('')
    const defaultEnd = scope === 'week' ? format(endOfWeek(parseISO(anchor), { weekStartsOn: 1 }), 'yyyy-MM-dd') : scope === 'month' ? format(endOfMonth(parseISO(anchor)), 'yyyy-MM-dd') : anchor
    const plan: PlanningDetails = { kind, scope, anchor }
    try {
      await onSave({ category, class_id: category === 'academic' ? classId : null, is_academic: category === 'academic', start_date: scope === 'anytime' ? null : anchor, duration: scope, status: kind === 'note' ? entry?.status ?? 'todo' : status, completed_at: status === 'done' ? entry?.completed_at ?? new Date().toISOString() : null, title: title.trim(), description: description.trim() || null, priority,
        due_date: kind === 'task' ? scope === 'anytime' ? deadline || null : deadline || defaultEnd : null, recurrence_pattern: `planner:${JSON.stringify(plan)}` })
      onClose()
    } catch {
      setError('Could not save. Please try again.')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4 max-h-[70dvh] overflow-y-auto px-1">
      <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
        {(['task', 'note'] as const).map(value => (
          <button key={value} type="button" onClick={() => setKind(value)} aria-pressed={kind === value}
            className={cn('flex-1 rounded-lg py-2 text-sm font-semibold capitalize', kind === value ? 'bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-300 shadow-sm' : 'text-slate-400')}>
            {value}
          </button>
        ))}
      </div>
      <label className="block text-xs font-semibold text-slate-500">Title
        <input autoFocus required maxLength={300} value={title} onChange={e => setTitle(e.target.value)} placeholder={kind === 'task' ? 'What would you like to get done?' : 'Note title'} className={cn(field, 'mt-1.5')} />
      </label>
      <label className="block text-xs font-semibold text-slate-500">{kind === 'note' ? 'Note' : 'Notes'}
        <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Ideas, details, things to remember…" className={cn(field, 'mt-1.5 resize-y')} />
      </label>
      {kind === 'task' && <><TaskCategoryFields category={category} classId={classId} onChange={(cat, id) => { setPickedCategory(true); setCategory(cat); setClassId(id) }} />
      <label className="block text-xs font-semibold text-slate-500">Status<select className={cn(field, 'mt-1.5')} value={status} onChange={e => setStatus(e.target.value as TaskStatus)}><option value="todo">Need to do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label></>}
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold text-slate-500">Duration
          <select value={scope} onChange={e => {setScope(e.target.value as PlanningScope);setDeadline('')}} className={cn(field, 'mt-1.5')}>
            <option value="day">This day</option><option value="week">This week</option><option value="month">This month</option><option value="custom">Custom</option><option value="anytime">Anytime</option>
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-500">Priority
          <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className={cn(field, 'mt-1.5')}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
          </select>
        </label>
      </div>
      {scope !== 'anytime' && <label className="block text-xs font-semibold text-slate-500">Start date
        <input required type="date" value={anchor} onChange={e => setAnchor(e.target.value)} className={cn(field, 'mt-1.5')} />
      </label>}
      {kind === 'task' && <label className="block text-xs font-semibold text-slate-500">Deadline <span className="font-normal">{scope === 'custom' ? '(required)' : scope === 'day' ? '(defaults to start date)' : '(defaults to period end)'}</span>
        <input type="date" required={scope === 'custom'} min={scope === 'anytime' ? undefined : anchor} max={scope === 'day' ? anchor : undefined} value={deadline} onChange={e => setDeadline(e.target.value)} className={cn(field, 'mt-1.5')} />
      </label>}
      {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-500">Cancel</button>
        <button type="submit" disabled={saving || !title.trim()} className="rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 px-4 py-2 text-sm font-semibold text-white">{saving ? 'Saving…' : entry ? 'Save changes' : kind === 'note' ? 'Add note' : 'Add task'}</button>
      </div>
    </form>
  )
}
