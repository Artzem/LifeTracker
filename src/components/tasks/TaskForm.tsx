import React, { useState, useEffect } from 'react'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { TaskCategoryFields } from './TaskCategoryFields'
import { planningDetails, planningRange } from '@/utils/monthlyPlanner'
import { taskCategory } from '@/utils/taskMetadata'
import { endOfMonth, endOfWeek, format, parseISO } from 'date-fns'
import type { Task, Priority, TaskCategory, TaskDuration, TaskStatus } from '@/types'
import { formatDateForInput } from '@/utils/dates'

interface TaskFormProps {
  task?: Task | null
  onSubmit: (data: Partial<Task>) => Promise<void>
  onCancel: () => void
}

export const TaskForm: React.FC<TaskFormProps> = ({ task, onSubmit, onCancel }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium' as Priority,
    due_date: '',
    is_recurring: false,
    recurrence_pattern: 'daily',
    is_academic: false,
    category: 'other' as TaskCategory, class_id: null as string | null, start_date: '', duration: 'day' as TaskDuration, status: 'todo' as TaskStatus,
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title,
        description: task.description ?? '',
        priority: task.priority,
        due_date: task.due_date ? formatDateForInput(task.due_date) : '',
        is_recurring: task.is_recurring,
        recurrence_pattern: task.recurrence_pattern ?? 'daily',
        is_academic: task.is_academic ?? false,
        category: taskCategory(task), class_id: task.class_id ?? null, start_date: planningRange(task)?.start ?? task.start_date ?? task.due_date ?? '', duration: task.duration ?? planningDetails(task)?.scope ?? 'day', status: task.status,
      })
    }
  }, [task])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required'); return }
    if (form.start_date && form.due_date && form.due_date < form.start_date) { setError('Deadline must be on or after the start date'); return }
    if (form.duration === 'day' && form.start_date && form.due_date && form.start_date !== form.due_date) { setError('Choose Week, Month, or Custom for a task spanning multiple days'); return }
    if (form.duration === 'custom' && (!form.start_date || !form.due_date)) { setError('Choose a start date and deadline'); return }
    const defaultEnd = form.start_date ? form.duration === 'week' ? format(endOfWeek(parseISO(form.start_date), {weekStartsOn:1}), 'yyyy-MM-dd') : form.duration === 'month' ? format(endOfMonth(parseISO(form.start_date)), 'yyyy-MM-dd') : form.start_date : null
    setSubmitting(true)
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        due_date: form.due_date || defaultEnd,
        category: form.category, class_id: form.category === 'academic' ? form.class_id : null, start_date: form.start_date || null, duration: form.duration,
        is_recurring: form.is_recurring,
        recurrence_pattern: form.is_recurring ? form.recurrence_pattern : task?.recurrence_pattern?.startsWith('planner:') ? task.recurrence_pattern : null,
        is_academic: form.category === 'academic',
        status: form.status,
        completed_at: form.status === 'done' ? task?.completed_at ?? new Date().toISOString() : null,
        position: task?.position ?? 0,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Title"
        placeholder="What needs to be done?"
        value={form.title}
        onChange={e => { setForm(p => ({ ...p, title: e.target.value })); setError('') }}
        error={error}
        autoFocus
      />

      <Textarea
        label="Description"
        placeholder="Add more details... (optional)"
        value={form.description}
        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
      />

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Priority"
          value={form.priority}
          onChange={e => setForm(p => ({ ...p, priority: e.target.value as Priority }))}
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
            { value: 'urgent', label: 'Urgent' },
          ]}
        />
        <Input
          label="Deadline"
          type="date"
          min={form.start_date || undefined}
          max={form.duration === 'day' ? form.start_date || undefined : undefined}
          value={form.due_date}
          onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))}
        />
      </div>

      <TaskCategoryFields category={form.category} classId={form.class_id} onChange={(category, class_id) => setForm(prev => ({...prev, category, class_id}))} />
      <Select label="Status" value={form.status} onChange={e => setForm(prev => ({...prev, status:e.target.value as TaskStatus}))} options={[{value:'todo',label:'Need to do'},{value:'in_progress',label:'In progress'},{value:'done',label:'Done'}]} />
      <Select label="Duration" value={form.duration} onChange={e => setForm(prev => ({...prev,duration:e.target.value as TaskDuration}))} options={[{value:'day',label:'Day'},{value:'week',label:'Week'},{value:'month',label:'Month'},{value:'custom',label:'Custom'},{value:'anytime',label:'Anytime'}]} />
      {form.duration !== 'anytime' && <Input label="Start date" type="date" value={form.start_date} onChange={e => setForm(prev => ({...prev,start_date:e.target.value}))} />}

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="is-recurring"
          checked={form.is_recurring}
          onChange={e => setForm(p => ({ ...p, is_recurring: e.target.checked }))}
          className="w-4 h-4 rounded text-brand-600 border-slate-300 dark:border-slate-600"
        />
        <label htmlFor="is-recurring" className="text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          Recurring task
        </label>
        {form.is_recurring && (
          <Select
            value={form.recurrence_pattern}
            onChange={e => setForm(p => ({ ...p, recurrence_pattern: e.target.value }))}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="primary" loading={submitting} className="flex-1">
          {task ? 'Save Changes' : 'Create Task'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
