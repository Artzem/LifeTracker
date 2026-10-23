import React, { useMemo, useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { PageLoader } from '@/components/ui/Spinner'
import { Plus } from '@/components/ui/Icons'
import { HabitCard } from '@/components/habits/HabitCard'
import { useHabits } from '@/hooks/useHabits'
import { addCategory, browserTimezone } from '@/utils/habits'

const timezones = (): string[] => {
  const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf
  try { if (supported) return supported('timeZone') } catch { /* older browsers */ }
  return ['America/Chicago', 'America/New_York', 'America/Denver', 'America/Los_Angeles', 'Europe/Madrid', 'Europe/London', 'UTC']
}

export const Habits: React.FC = () => {
  const { data, today, loading, ready, error, save, reload } = useHabits()
  const [newName, setNewName] = useState('')
  const zones = useMemo(() => {
    const list = timezones()
    return list.includes(data.timezone) ? list : [data.timezone, ...list]
  }, [data.timezone])
  const doneCount = data.categories.filter(c => data.log[c.id]?.[today]?.done).length
  const [y, m, d] = today.split('-').map(Number)
  const todayLabel = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    save(prev => addCategory(prev, newName.trim()))
    setNewName('')
  }

  if (loading && !ready) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header title="Daily Habits & Streaks" description={`${todayLabel} · ${doneCount}/${data.categories.length} done today`} />
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
        {error && <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 p-3 text-sm text-amber-700 dark:text-amber-400">{error} <button onClick={() => void reload()} className="ml-2 underline">Retry</button></p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {data.categories.map(category => <HabitCard key={category.id} category={category} data={data} today={today} disabled={!ready} onSave={save} />)}
        </div>

        <form onSubmit={submit} className="card p-4 flex flex-col sm:flex-row gap-2">
          <input value={newName} onChange={e => setNewName(e.target.value)} disabled={!ready} placeholder="New habit category, e.g. Gym" aria-label="New habit category" className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-violet-400" />
          <Button variant="primary" size="sm" disabled={!ready || !newName.trim()}><Plus className="h-4 w-4" />Add category</Button>
        </form>

        <label className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          Day starts at midnight in
          <select value={data.timezone} disabled={!ready} onChange={e => save(prev => ({ ...prev, timezone: e.target.value, updatedAt: new Date().toISOString() }))} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-slate-600 dark:text-slate-300">
            {zones.map(zone => <option key={zone} value={zone}>{zone.replace(/_/g, ' ')}</option>)}
          </select>
          {data.timezone !== browserTimezone() && <button type="button" onClick={() => save(prev => ({ ...prev, timezone: browserTimezone(), updatedAt: new Date().toISOString() }))} className="text-violet-500 font-semibold">Use this device ({browserTimezone().replace(/_/g, ' ')})</button>}
        </label>
      </div>
    </div>
  )
}
