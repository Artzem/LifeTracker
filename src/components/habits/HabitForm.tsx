import React, { useState, useEffect } from 'react'
import { Input, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { HABIT_COLORS, HABIT_ICONS } from '@/utils/constants'
import { cn } from '@/utils/helpers'
import type { Habit } from '@/types'

interface HabitFormProps {
  habit?: Habit | null
  onSubmit: (data: Partial<Habit>) => Promise<void>
  onCancel: () => void
}

export const HabitForm: React.FC<HabitFormProps> = ({ habit, onSubmit, onCancel }) => {
  const [form, setForm] = useState<{
    name: string
    description: string
    color: string
    icon: string
    frequency: 'daily' | 'weekly'
  }>({
    name: '',
    description: '',
    color: HABIT_COLORS[0],
    icon: HABIT_ICONS[0],
    frequency: 'daily',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (habit) {
      setForm({
        name: habit.name,
        description: habit.description ?? '',
        color: habit.color,
        icon: habit.icon,
        frequency: habit.frequency,
      })
    }
  }, [habit])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('Name is required'); return }
    setSubmitting(true)
    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim() || null,
        color: form.color,
        icon: form.icon,
        frequency: form.frequency,
        target_days: form.frequency === 'daily' ? [0,1,2,3,4,5,6] : [1,2,3,4,5],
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
        label="Habit Name"
        placeholder="e.g. Morning Run, Read 30 min..."
        value={form.name}
        onChange={e => { setForm(p => ({ ...p, name: e.target.value })); setError('') }}
        error={error}
        autoFocus
      />

      <Textarea
        label="Description"
        placeholder="Why is this habit important? (optional)"
        value={form.description}
        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
        className="h-16"
      />

      {/* Icon picker */}
      <div>
        <label className="label">Icon</label>
        <div className="flex flex-wrap gap-2">
          {HABIT_ICONS.map(icon => (
            <button
              key={icon}
              type="button"
              onClick={() => setForm(p => ({ ...p, icon }))}
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all',
                form.icon === icon
                  ? 'ring-2 ring-brand-500 ring-offset-1 bg-brand-50 dark:bg-brand-950/30'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Color picker */}
      <div>
        <label className="label">Color</label>
        <div className="flex flex-wrap gap-2">
          {HABIT_COLORS.map(color => (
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

      {/* Frequency */}
      <div>
        <label className="label">Frequency</label>
        <div className="flex gap-2">
          {(['daily', 'weekly'] as const).map(freq => (
            <button
              key={freq}
              type="button"
              onClick={() => setForm(p => ({ ...p, frequency: freq }))}
              className={cn(
                'flex-1 py-2 rounded-xl text-sm font-medium transition-all',
                form.frequency === freq
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {freq.charAt(0).toUpperCase() + freq.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="primary" loading={submitting} className="flex-1">
          {habit ? 'Save Changes' : 'Create Habit'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
