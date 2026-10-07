import React, { useState } from 'react'
import type { Priority, Task } from '@/types'
import { planningDetails, type PlanningDetails, type PlanningScope } from '@/utils/monthlyPlanner'
import { cn } from '@/utils/helpers'

export interface PlanningEntryValues {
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
  const [kind, setKind] = useState(details?.kind ?? initialKind)
  const [title, setTitle] = useState(entry?.title ?? '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [priority, setPriority] = useState<Priority>(entry?.priority ?? 'medium')
  const [scope, setScope] = useState<PlanningScope>(details?.scope ?? (entry && !entry.due_date ? 'anytime' : 'day'))
  const [anchor, setAnchor] = useState(details?.anchor ?? entry?.due_date ?? selectedDate)
  const [deadline, setDeadline] = useState(entry?.due_date ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim() || saving) return
    setSaving(true)
    setError('')
    const plan: PlanningDetails = { kind, scope, anchor }
    try {
      await onSave({ title: title.trim(), description: description.trim() || null, priority,
        due_date: kind === 'task' ? deadline || null : null, recurrence_pattern: `planner:${JSON.stringify(plan)}` })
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
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold text-slate-500">Plan for
          <select value={scope} onChange={e => setScope(e.target.value as PlanningScope)} className={cn(field, 'mt-1.5')}>
            <option value="day">This day</option><option value="week">This week</option><option value="month">This month</option><option value="anytime">Anytime</option>
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-500">Priority
          <select value={priority} onChange={e => setPriority(e.target.value as Priority)} className={cn(field, 'mt-1.5')}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
          </select>
        </label>
      </div>
      {scope !== 'anytime' && <label className="block text-xs font-semibold text-slate-500">{scope === 'day' ? 'Day' : scope === 'week' ? 'Week containing' : 'Month containing'}
        <input required type="date" value={anchor} onChange={e => setAnchor(e.target.value)} className={cn(field, 'mt-1.5')} />
      </label>}
      {kind === 'task' && <label className="block text-xs font-semibold text-slate-500">Deadline <span className="font-normal">(optional)</span>
        <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className={cn(field, 'mt-1.5')} />
      </label>}
      {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" disabled={saving} onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-500">Cancel</button>
        <button type="submit" disabled={saving || !title.trim()} className="rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 px-4 py-2 text-sm font-semibold text-white">{saving ? 'Saving…' : entry ? 'Save changes' : kind === 'note' ? 'Add note' : 'Add task'}</button>
      </div>
    </form>
  )
}
