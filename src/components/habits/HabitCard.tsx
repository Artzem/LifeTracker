import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, ChevronRight, Flame, Pencil, Plus, Trash2, X } from '@/components/ui/Icons'
import { ProgressBar } from '@/components/ui/Progress'
import { cn } from '@/utils/helpers'
import {
  addItem, bestStreak, currentStreak, dayOf, deleteCategory, deleteItem, requiredItems, shiftDay,
  toggleItem, updateCategory, updateItem, type HabitCategory, type HabitsData,
} from '@/utils/habits'

const field = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-violet-400'

export const HabitCard: React.FC<{
  category: HabitCategory
  data: HabitsData
  today: string
  disabled: boolean
  onSave: (update: (data: HabitsData) => HabitsData) => void
}> = ({ category, data, today, disabled, onSave }) => {
  const [editing, setEditing] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes] = useState(category.notes)
  const [newItem, setNewItem] = useState('')
  useEffect(() => setNotes(category.notes), [category.notes])

  const { checked, done } = dayOf(data, category.id, today)
  const targets = requiredItems(category)
  const completed = targets.filter(i => checked.includes(i.id)).length
  const streak = currentStreak(data, category.id, today)
  const best = bestStreak(data, category.id)
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))

  const submitItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newItem.trim()) return
    onSave(d => addItem(d, category.id, newItem.trim(), today))
    setNewItem('')
  }

  return (
    <motion.article layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('card p-4 sm:p-5 space-y-4', done && 'border-emerald-300/70 dark:border-emerald-800/60')}>
      <div className="flex items-start gap-3">
        <span className="text-2xl leading-none mt-0.5" aria-hidden="true">{category.emoji}</span>
        <div className="min-w-0 flex-1">
          {editing
            ? <div className="flex gap-2">
                <input aria-label="Emoji" defaultValue={category.emoji} onBlur={e => e.target.value.trim() && e.target.value !== category.emoji && onSave(d => updateCategory(d, category.id, { emoji: e.target.value.trim() }, today))} className={cn(field, 'w-14 text-center')} />
                <input aria-label="Category name" defaultValue={category.name} onBlur={e => e.target.value.trim() && e.target.value !== category.name && onSave(d => updateCategory(d, category.id, { name: e.target.value.trim() }, today))} className={field} />
              </div>
            : <h2 className="font-bold text-slate-900 dark:text-slate-100 truncate">{category.name}</h2>}
          <p className="mt-1 text-xs text-slate-400">{completed}/{targets.length} completed{done && <span className="ml-2 font-semibold text-emerald-500">Done today</span>}</p>
        </div>
        <div className={cn('flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold tabular-nums', streak > 0 ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400')} title={`Current streak · best ${best}`}>
          <Flame size={14} />{streak}<span className="text-[10px] font-semibold">{streak === 1 ? 'day' : 'days'}</span>
        </div>
      </div>

      <ProgressBar value={completed} max={Math.max(targets.length, 1)} size="sm" />

      <ul className="space-y-1.5">
        {category.items.map(item => {
          const on = checked.includes(item.id)
          return <li key={item.id} className="flex items-center gap-2.5">
            {editing
              ? <>
                  <input aria-label="Item label" defaultValue={item.label} onBlur={e => e.target.value.trim() && e.target.value !== item.label && onSave(d => updateItem(d, category.id, item.id, { label: e.target.value.trim() }, today))} className={field} />
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 whitespace-nowrap"><input type="checkbox" className="accent-violet-600" checked={item.required} onChange={e => onSave(d => updateItem(d, category.id, item.id, { required: e.target.checked }, today))} />Required</label>
                  <button aria-label={`Delete ${item.label}`} onClick={() => onSave(d => deleteItem(d, category.id, item.id, today))} className="p-1 text-slate-400 hover:text-rose-500"><X size={13} /></button>
                </>
              : <button disabled={disabled} onClick={() => onSave(d => toggleItem(d, category.id, item.id, today))} aria-pressed={on} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 disabled:opacity-50">
                  <span className={cn('w-4 h-4 shrink-0 rounded-md border-2 flex items-center justify-center transition-colors', on ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600')}>{on && <Check size={10} />}</span>
                  <span className={cn('text-sm', on ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200')}>{item.label}</span>
                  {!item.required && <span className="ml-auto text-[10px] text-slate-400">optional</span>}
                </button>}
          </li>
        })}
        {category.items.length === 0 && !editing && <li className="text-xs text-slate-400">No checklist items yet. Use edit to add some.</li>}
      </ul>

      {editing && <form onSubmit={submitItem} className="flex gap-2">
        <input value={newItem} onChange={e => setNewItem(e.target.value)} placeholder="New checklist item…" className={field} />
        <button className="flex items-center gap-1 rounded-lg bg-violet-600 hover:bg-violet-700 px-3 text-xs font-semibold text-white"><Plus size={12} />Add</button>
      </form>}

      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1" aria-label="Last 7 days">
          {week.map(day => <span key={day} title={day} className={cn('w-2.5 h-2.5 rounded-full', dayOf(data, category.id, day).done ? 'bg-emerald-500' : day === today ? 'border border-slate-300 dark:border-slate-600' : 'bg-slate-200 dark:bg-slate-700')} />)}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setEditing(v => !v)} disabled={disabled} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:text-violet-500 disabled:opacity-50">{editing ? <><Check size={12} />Done</> : <><Pencil size={12} />Edit</>}</button>
          {editing && <button onClick={() => { if (confirm(`Delete "${category.name}" and its streak history?`)) onSave(d => deleteCategory(d, category.id)) }} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:text-rose-500"><Trash2 size={12} />Delete</button>}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
        <button onClick={() => setNotesOpen(v => !v)} aria-expanded={notesOpen} className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
          {notesOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}Notes{category.notes && !notesOpen && <span className="ml-1 font-normal truncate max-w-[180px]">— {category.notes}</span>}
        </button>
        <AnimatePresence initial={false}>
          {notesOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <textarea value={notes} disabled={disabled} onChange={e => setNotes(e.target.value)} onBlur={() => notes !== category.notes && onSave(d => updateCategory(d, category.id, { notes }, today))} rows={3} placeholder="Resources, links, what to focus on…" className={cn(field, 'mt-2 resize-y')} />
          </motion.div>}
        </AnimatePresence>
      </div>
    </motion.article>
  )
}
