import React, { useState, useEffect } from 'react'
import { Input, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { GOAL_COLORS } from '@/utils/constants'
import { cn } from '@/utils/helpers'
import { formatDateForInput } from '@/utils/dates'
import type { Goal, GoalStatus } from '@/types'

interface GoalFormProps {
  goal?: Goal | null
  onSubmit: (data: Partial<Goal>) => Promise<void>
  onCancel: () => void
}

export const GoalForm: React.FC<GoalFormProps> = ({ goal, onSubmit, onCancel }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    color: GOAL_COLORS[0],
    target_date: '',
    status: 'active' as GoalStatus,
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (goal) {
      setForm({
        title: goal.title,
        description: goal.description ?? '',
        color: goal.color,
        target_date: goal.target_date ? formatDateForInput(goal.target_date) : '',
        status: goal.status,
      })
    }
  }, [goal])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) { setError('Title is required'); return }
    setSubmitting(true)
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim() || null,
        color: form.color,
        target_date: form.target_date || null,
        status: form.status,
        progress: goal?.progress ?? 0,
        position: goal?.position ?? 0,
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
        label="Goal Title"
        placeholder="What do you want to achieve?"
        value={form.title}
        onChange={e => { setForm(p => ({ ...p, title: e.target.value })); setError('') }}
        error={error}
        autoFocus
      />

      <Textarea
        label="Description"
        placeholder="Why does this goal matter to you? (optional)"
        value={form.description}
        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Target Date"
          type="date"
          value={form.target_date}
          onChange={e => setForm(p => ({ ...p, target_date: e.target.value }))}
        />
        <div>
          <label className="label">Status</label>
          <div className="flex gap-1.5">
            {(['active', 'paused', 'completed'] as GoalStatus[]).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setForm(p => ({ ...p, status: s }))}
                className={cn(
                  'flex-1 py-2 rounded-xl text-xs font-medium transition-all',
                  form.status === s
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Color picker */}
      <div>
        <label className="label">Color</label>
        <div className="flex flex-wrap gap-2">
          {GOAL_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => setForm(p => ({ ...p, color }))}
              className={cn(
                'w-7 h-7 rounded-full transition-all',
                form.color === color && 'ring-2 ring-offset-2 ring-slate-400 dark:ring-slate-500 scale-110'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="primary" loading={submitting} className="flex-1">
          {goal ? 'Save Changes' : 'Create Goal'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
