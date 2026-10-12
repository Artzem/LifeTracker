import React, { useState, useEffect } from 'react'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { Task, Priority } from '@/types'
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
      })
    }
  }, [task])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required'); return }
    setSubmitting(true)
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        due_date: form.due_date || null,
        is_recurring: form.is_recurring,
        recurrence_pattern: form.is_recurring ? form.recurrence_pattern : null,
        is_academic: form.is_academic,
        status: task?.status ?? 'todo',
        completed_at: task?.completed_at ?? null,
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
          label="Due Date"
          type="date"
          value={form.due_date}
          onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))}
        />
      </div>

      <Select
        label="Type"
        value={form.is_academic ? 'academic' : 'non_academic'}
        onChange={e => setForm(p => ({ ...p, is_academic: e.target.value === 'academic' }))}
        options={[
          { value: 'non_academic', label: 'Non-academic' },
          { value: 'academic', label: 'Academic' },
        ]}
      />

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
