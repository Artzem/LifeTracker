import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { useFinance } from '@/hooks/useFinance'
import {
  GOAL_COLORS, fmt, fmtDecimal, BUCKET_CATEGORIES, bucketCategoryOf, guessBucketCategory,
  type FinanceGoal, type BudgetBucket, type BucketItem, type BucketCategory,
} from '@/services/financeService'
import { Plus, X, Trash2, Pencil, Check, ChevronDown } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'

const GOAL_EMOJIS = ['🏖️', '🏠', '🚗', '✈️', '💍', '📱', '💻', '🎓', '🏋️', '🎸', '🐕', '💰', '🏥', '🛍️', '🎯']

// ── Add goal form ─────────────────────────────────────────────────────────────

const AddGoalForm: React.FC<{ onAdd: (g: Omit<FinanceGoal, 'id'>) => void; onClose: () => void }> =
  ({ onAdd, onClose }) => {
    const [title, setTitle]   = useState('')
    const [target, setTarget] = useState('')
    const [current, setCurrent] = useState('0')
    const [targetDate, setTargetDate] = useState('')
    const [emoji, setEmoji]   = useState('🎯')
    const [color, setColor]   = useState(GOAL_COLORS[0])

    const submit = (e: React.FormEvent) => {
      e.preventDefault()
      const t = parseFloat(target)
      if (!title.trim() || !t || t <= 0) return
      onAdd({
        title: title.trim(),
        emoji,
        targetAmount: t,
        currentAmount: parseFloat(current) || 0,
        targetDate: targetDate || null,
        color,
      })
    }

    return (
      <motion.form
        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
        onSubmit={submit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-violet-200 dark:border-violet-800/50 p-5 space-y-4"
      >
        {/* Emoji picker */}
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Pick an emoji</p>
          <div className="flex flex-wrap gap-1.5">
            {GOAL_EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => setEmoji(e)}
                className={cn('w-8 h-8 rounded-lg text-lg flex items-center justify-center transition-all', emoji === e ? 'bg-violet-100 dark:bg-violet-900/40 ring-2 ring-violet-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800')}>
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Color picker */}
        <div className="flex gap-2">
          {GOAL_COLORS.map(c => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={cn('w-6 h-6 rounded-full transition-all', color === c && 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900')}
              style={{ background: c }} />
          ))}
        </div>

        {/* Title */}
        <input autoFocus type="text" placeholder="Goal name (e.g. Emergency Fund)"
          value={title} onChange={e => setTitle(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300 dark:placeholder:text-slate-600" />

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Target ($)</label>
            <input type="number" min="0" step="0.01" placeholder="5000"
              value={target} onChange={e => setTarget(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Saved so far ($)</label>
            <input type="number" min="0" step="0.01" placeholder="0"
              value={current} onChange={e => setCurrent(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Target date</label>
            <input type="date"
              value={targetDate} onChange={e => setTargetDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit"
            className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors">
            Add Goal
          </button>
          <button type="button" onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm transition-colors hover:bg-slate-200 dark:hover:bg-slate-700">
            Cancel
          </button>
        </div>
      </motion.form>
    )
  }

// ── Goal card ─────────────────────────────────────────────────────────────────

const GoalCard: React.FC<{
  goal: FinanceGoal
  onUpdate: (id: string, patch: Partial<Omit<FinanceGoal, 'id'>>) => void
  onDelete: (id: string) => void
}> = ({ goal, onUpdate, onDelete }) => {
  const [editing, setEditing] = useState(false)
  const [deposit, setDeposit] = useState('')

  const pct = Math.min(100, goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0)
  const done = pct >= 100

  const addDeposit = () => {
    const n = parseFloat(deposit)
    if (!n) return
    onUpdate(goal.id, { currentAmount: Math.min(goal.targetAmount, goal.currentAmount + n) })
    setDeposit('')
    setEditing(false)
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: goal.color + '20' }}>
            {goal.emoji}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{goal.title}</p>
            {goal.targetDate && (
              <p className="text-[11px] text-slate-400">By {format(new Date(goal.targetDate + 'T12:00:00'), 'MMM d, yyyy')}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {done && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">Done!</span>}
          <button onClick={() => onDelete(goal.id)} className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-700 dark:text-slate-300">{fmt(goal.currentAmount)}</span>
          <span className="text-slate-400">{fmt(goal.targetAmount)} · {Math.round(pct)}%</span>
        </div>
        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ background: goal.color }}
          />
        </div>
        {!done && goal.targetAmount > goal.currentAmount && (
          <p className="text-[11px] text-slate-400 mt-1">{fmt(goal.targetAmount - goal.currentAmount)} to go</p>
        )}
      </div>

      {/* Deposit control */}
      {!done && (
        <div className="mt-3">
          {editing ? (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">$</span>
                <input autoFocus type="number" min="0" step="0.01" placeholder="Amount"
                  value={deposit} onChange={e => setDeposit(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') addDeposit(); if (e.key === 'Escape') setEditing(false) }}
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
              </div>
              <button onClick={addDeposit} className="px-2.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700">
                <Check size={12} />
              </button>
              <button onClick={() => setEditing(false)} className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-600 text-xs">
                <X size={12} />
              </button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-700 transition-colors">
              <Pencil size={11} /> Add deposit
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Bucket (Trips & Events) ───────────────────────────────────────────────────

const BUCKET_EMOJIS = ['✈️', '🏖️', '🎉', '🍽️', '🛒', '🎭', '🏕️', '🎸', '🚢', '🏔️', '🎊', '🎟️', '🧳', '🌍', '🏄']

const AddBucketForm: React.FC<{ onAdd: (b: Omit<BudgetBucket, 'id' | 'items' | 'createdAt'>) => void; onClose: () => void }> =
  ({ onAdd, onClose }) => {
    const [name, setName]   = useState('')
    const [emoji, setEmoji] = useState('✈️')
    const [color, setColor] = useState(GOAL_COLORS[1])

    const submit = (e: React.FormEvent) => {
      e.preventDefault()
      if (!name.trim()) return
      onAdd({ name: name.trim(), emoji, color })
    }

    return (
      <motion.form
        initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
        onSubmit={submit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-cyan-200 dark:border-cyan-800/50 p-5 space-y-4"
      >
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Pick an emoji</p>
          <div className="flex flex-wrap gap-1.5">
            {BUCKET_EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => setEmoji(e)}
                className={cn('w-8 h-8 rounded-lg text-lg flex items-center justify-center transition-all', emoji === e ? 'bg-cyan-100 dark:bg-cyan-900/40 ring-2 ring-cyan-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800')}>
                {e}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          {GOAL_COLORS.map(c => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={cn('w-6 h-6 rounded-full transition-all', color === c && 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900')}
              style={{ background: c }} />
          ))}
        </div>
        <input autoFocus type="text" placeholder="Name (e.g. Spain Trip)"
          value={name} onChange={e => setName(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-cyan-400 placeholder:text-slate-300 dark:placeholder:text-slate-600" />
        <div className="flex gap-2">
          <button type="submit"
            className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold transition-colors">
            Create
          </button>
          <button type="button" onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm transition-colors hover:bg-slate-200 dark:hover:bg-slate-700">
            Cancel
          </button>
        </div>
      </motion.form>
    )
  }

// One expense row. The category picker is always there; on categorized rows it
// stays hidden until hover so the list keeps its clean look.
const BucketItemRow: React.FC<{
  item: BucketItem
  pinnedPicker: boolean
  onAddToTracker: (item: BucketItem) => void
  onDelete: (itemId: string) => void
  onSetCategory: (itemId: string, category: BucketCategory) => void
}> = ({ item, pinnedPicker, onAddToTracker, onDelete, onSetCategory }) => (
  <div className="flex items-center gap-2 group/item py-1.5 border-b border-slate-50 dark:border-slate-800/60 last:border-0">
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
          {fmtDecimal(item.amount)}
        </span>
        {item.note && (
          <span className="text-xs text-slate-400 dark:text-slate-500 truncate">{item.note}</span>
        )}
      </div>
      <span className="text-[10px] text-slate-300 dark:text-slate-600">
        {format(new Date(item.date + 'T12:00:00'), 'MMM d, yyyy')}
      </span>
    </div>

    <select
      value={bucketCategoryOf(item)}
      onChange={e => onSetCategory(item.id, e.target.value as BucketCategory)}
      title="Change category"
      className={cn(
        'text-[10px] font-medium px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 outline-none focus:border-cyan-400 cursor-pointer flex-shrink-0 max-w-32 transition-opacity',
        !pinnedPicker && 'opacity-0 group-hover/item:opacity-100 focus:opacity-100'
      )}
    >
      {BUCKET_CATEGORIES.map(c => (
        <option key={c.key} value={c.key}>{c.emoji} {c.label}</option>
      ))}
    </select>

    <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
      {!item.addedToTracker ? (
        <button
          onClick={() => onAddToTracker(item)}
          className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-100 dark:hover:bg-cyan-900/40 border border-cyan-200 dark:border-cyan-800 whitespace-nowrap transition-colors">
          + tracker
        </button>
      ) : (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
          added ✓
        </span>
      )}
      <button onClick={() => onDelete(item.id)} className="p-1 rounded text-slate-300 hover:text-rose-400 transition-colors">
        <X size={11} />
      </button>
    </div>
  </div>
)

// Category accordions for one set of expenses — a whole trip, or one month of it.
const CategoryGroupList: React.FC<{
  items: BucketItem[]
  scope: string   // key prefix so each month's accordions open independently
  openGroups: Record<string, boolean>
  onToggleGroup: (key: string) => void
  onAddToTracker: (item: BucketItem) => void
  onDeleteItem: (itemId: string) => void
  onSetCategory: (itemId: string, category: BucketCategory) => void
}> = ({ items, scope, openGroups, onToggleGroup, onAddToTracker, onDeleteItem, onSetCategory }) => {
  // Category comes from the note text unless it was manually reassigned.
  // sort() is stable, so same-day expenses keep newest-added-first order.
  const groups = BUCKET_CATEGORIES
    .map(cat => {
      const catItems = items
        .filter(i => bucketCategoryOf(i) === cat.key)
        .sort((a, b) => b.date.localeCompare(a.date))
      return { ...cat, items: catItems, subtotal: catItems.reduce((s, i) => s + i.amount, 0) }
    })
    .filter(g => g.items.length > 0)

  return (
    <div className="space-y-1.5">
      {groups.map(g => {
        const key = `${scope}:${g.key}`
        const open = !!openGroups[key]
        return (
          <div key={g.key} className="rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
            <button
              onClick={() => onToggleGroup(key)}
              className="w-full flex items-center gap-1.5 px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
            >
              <span className="text-xs">{g.emoji}</span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 truncate">
                {g.label}
              </span>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-full px-1.5 py-px flex-shrink-0">
                {g.items.length}
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 ml-auto">
                {fmtDecimal(g.subtotal)}
              </span>
              <ChevronDown size={11} className={cn('text-slate-300 transition-transform flex-shrink-0', open && 'rotate-180')} />
            </button>

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-2.5 pb-1">
                    {g.items.map(item => (
                      <BucketItemRow
                        key={item.id}
                        item={item}
                        pinnedPicker={g.key === 'other'}
                        onAddToTracker={onAddToTracker}
                        onDelete={onDeleteItem}
                        onSetCategory={onSetCategory}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

// Newest month first. Items are keyed by the yyyy-MM of their date.
const monthsOf = (items: BucketItem[]) => {
  const map = new Map<string, BucketItem[]>()
  for (const i of items) {
    const key = (i.date ?? '').slice(0, 7) || 'undated'
    map.set(key, [...(map.get(key) ?? []), i])
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, monthItems]) => ({
      key,
      items: monthItems,
      subtotal: monthItems.reduce((s, i) => s + i.amount, 0),
    }))
}

const monthLabel = (key: string) =>
  key === 'undated' ? 'Undated' : format(new Date(key + '-01T12:00:00'), 'MMMM yyyy')

const BucketCard: React.FC<{
  bucket: BudgetBucket
  onDelete: (id: string) => void
  onAddItem: (bucketId: string, item: Omit<BucketItem, 'id' | 'addedToTracker'>) => void
  onDeleteItem: (bucketId: string, itemId: string) => void
  onAddToTracker: (bucketId: string, itemId: string, item: BucketItem) => void
  onSetItemCategory: (bucketId: string, itemId: string, category: BucketCategory) => void
}> = ({ bucket, onDelete, onAddItem, onDeleteItem, onAddToTracker, onSetItemCategory }) => {
  const [expanded, setExpanded] = useState(true)
  const [addingItem, setAddingItem] = useState(false)
  const [itemAmount, setItemAmount] = useState('')
  const [itemNote, setItemNote] = useState('')
  const [itemDate, setItemDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  // Everything starts collapsed; adding an expense opens the path to it
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({})
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  const total = bucket.items.reduce((s, i) => s + i.amount, 0)
  const months = monthsOf(bucket.items)
  // A trip inside a single month doesn't need a month row to click through
  const singleMonth = months.length <= 1

  const toggleGroup = (key: string) => setOpenGroups(prev => ({ ...prev, [key]: !prev[key] }))
  const addToTracker = (item: BucketItem) => onAddToTracker(bucket.id, item.id, item)
  const deleteItem = (itemId: string) => onDeleteItem(bucket.id, itemId)
  const setCategory = (itemId: string, cat: BucketCategory) => onSetItemCategory(bucket.id, itemId, cat)

  const submitItem = (e: React.FormEvent) => {
    e.preventDefault()
    const n = parseFloat(itemAmount)
    if (!n || n <= 0) return
    const note = itemNote.trim()
    onAddItem(bucket.id, { amount: n, note, date: itemDate })
    // Reveal where it landed — the month, and its category in either layout
    const monthKey = itemDate.slice(0, 7)
    const cat = guessBucketCategory(note)
    setOpenMonths(prev => ({ ...prev, [monthKey]: true }))
    setOpenGroups(prev => ({ ...prev, [`${monthKey}:${cat}`]: true, [`all:${cat}`]: true }))
    setItemAmount('')
    setItemNote('')
    setItemDate(format(new Date(), 'yyyy-MM-dd'))
    setAddingItem(false)
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
          style={{ background: bucket.color + '25' }}>
          {bucket.emoji}
        </div>
        <button onClick={() => setExpanded(v => !v)} className="flex-1 flex items-center gap-2 text-left min-w-0">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{bucket.name}</span>
          <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: bucket.color }}>
            {fmtDecimal(total)}
          </span>
          <ChevronDown size={13} className={cn('text-slate-300 transition-transform shrink-0 ml-auto', expanded && 'rotate-180')} />
        </button>
        <button onClick={() => onDelete(bucket.id)} className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0">
          <Trash2 size={13} />
        </button>
      </div>

      {/* Body */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">
              {/* Add expense — always at the top */}
              <AnimatePresence initial={false} mode="wait">
                {addingItem ? (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    onSubmit={submitItem}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-2 flex-wrap pb-3">
                      <div className="relative w-28 flex-shrink-0">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">$</span>
                        <input autoFocus type="number" min="0" step="0.01" placeholder="0.00"
                          value={itemAmount} onChange={e => setItemAmount(e.target.value)}
                          className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs outline-none border border-slate-200 dark:border-slate-700 focus:border-cyan-400" />
                      </div>
                      <input type="text" placeholder="Note (e.g. metro pass, tapas)"
                        value={itemNote} onChange={e => setItemNote(e.target.value)}
                        className="flex-1 min-w-24 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs outline-none border border-slate-200 dark:border-slate-700 focus:border-cyan-400 placeholder:text-slate-300" />
                      <input type="date"
                        value={itemDate} onChange={e => setItemDate(e.target.value)}
                        className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs outline-none border border-slate-200 dark:border-slate-700 focus:border-cyan-400" />
                      <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-700 flex-shrink-0">
                        <Check size={12} />
                      </button>
                      <button type="button" onClick={() => setAddingItem(false)} className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-600 text-xs flex-shrink-0">
                        <X size={12} />
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.button
                    key="button"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}
                    onClick={() => setAddingItem(true)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 transition-colors pb-3">
                    <Plus size={12} /> Add expense
                  </motion.button>
                )}
              </AnimatePresence>

              {bucket.items.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">No expenses yet</p>
              ) : singleMonth ? (
                <CategoryGroupList
                  items={bucket.items}
                  scope="all"
                  openGroups={openGroups}
                  onToggleGroup={toggleGroup}
                  onAddToTracker={addToTracker}
                  onDeleteItem={deleteItem}
                  onSetCategory={setCategory}
                />
              ) : (
                <div className="space-y-1.5">
                  {months.map(m => {
                    const open = !!openMonths[m.key]
                    return (
                      <div key={m.key} className="rounded-xl border border-slate-200 dark:border-slate-700/60 overflow-hidden">
                        <button
                          onClick={() => setOpenMonths(prev => ({ ...prev, [m.key]: !open }))}
                          className="w-full flex items-center gap-2 px-2.5 py-2 bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
                        >
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-300 truncate">
                            {monthLabel(m.key)}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-full px-1.5 py-px flex-shrink-0">
                            {m.items.length}
                          </span>
                          <span className="text-xs font-bold tabular-nums ml-auto" style={{ color: bucket.color }}>
                            {fmtDecimal(m.subtotal)}
                          </span>
                          <ChevronDown size={12} className={cn('text-slate-400 transition-transform flex-shrink-0', open && 'rotate-180')} />
                        </button>

                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="p-2">
                                <CategoryGroupList
                                  items={m.items}
                                  scope={m.key}
                                  openGroups={openGroups}
                                  onToggleGroup={toggleGroup}
                                  onAddToTracker={addToTracker}
                                  onDeleteItem={deleteItem}
                                  onSetCategory={setCategory}
                                />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export const FinanceGoals: React.FC = () => {
  const { goals, addGoal, updateGoal, deleteGoal, buckets, addBucket, deleteBucket, addBucketItem, deleteBucketItem, markBucketItemAdded, setBucketItemCategory } = useFinance()
  const [adding, setAdding] = useState(false)
  const [addingBucket, setAddingBucket] = useState(false)

  const active    = goals.filter(g => g.currentAmount < g.targetAmount)
  const completed = goals.filter(g => g.currentAmount >= g.targetAmount)

  const handleAddToTracker = (bucketId: string, itemId: string, item: BucketItem) => {
    markBucketItemAdded(bucketId, itemId, {
      type: 'expense',
      amount: item.amount,
      category: 'ETC',
      date: item.date,
      note: item.note || 'Trip/event expense',
    })
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-10">
      {/* ── Goals ── */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Financial Goals</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {active.length} active · {completed.length} completed
            </p>
          </div>
          <button onClick={() => setAdding(v => !v)}
            className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white transition-colors">
            <Plus size={15} /> New Goal
          </button>
        </div>

        <AnimatePresence initial={false}>
          {adding && (
            <AddGoalForm
              onAdd={g => { addGoal(g); setAdding(false) }}
              onClose={() => setAdding(false)}
            />
          )}
        </AnimatePresence>

        {goals.length === 0 && !adding && (
          <div className="text-center py-12 text-slate-300 dark:text-slate-600">
            <p className="text-4xl mb-3">🎯</p>
            <p className="text-sm font-medium">No goals yet — add your first savings goal.</p>
          </div>
        )}

        {active.length > 0 && (
          <div className="space-y-4">
            {active.map(g => (
              <GoalCard key={g.id} goal={g} onUpdate={updateGoal} onDelete={deleteGoal} />
            ))}
          </div>
        )}

        {completed.length > 0 && (
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">Completed</h2>
            <div className="space-y-4">
              {completed.map(g => (
                <GoalCard key={g.id} goal={g} onUpdate={updateGoal} onDelete={deleteGoal} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Trips & Events ── */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Trips & Events</h2>
            <p className="text-sm text-slate-400 mt-0.5">Track expenses per event — won't affect your main balance</p>
          </div>
          <button onClick={() => setAddingBucket(v => !v)}
            className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white transition-colors">
            <Plus size={15} /> New Trip
          </button>
        </div>

        <AnimatePresence initial={false}>
          {addingBucket && (
            <AddBucketForm
              onAdd={b => { addBucket(b); setAddingBucket(false) }}
              onClose={() => setAddingBucket(false)}
            />
          )}
        </AnimatePresence>

        {buckets.length === 0 && !addingBucket && (
          <div className="text-center py-12 text-slate-300 dark:text-slate-600">
            <p className="text-4xl mb-3">✈️</p>
            <p className="text-sm font-medium">No trips yet — create one to track expenses.</p>
          </div>
        )}

        <div className="space-y-4">
          {buckets.map(b => (
            <BucketCard
              key={b.id}
              bucket={b}
              onDelete={deleteBucket}
              onAddItem={addBucketItem}
              onDeleteItem={deleteBucketItem}
              onAddToTracker={handleAddToTracker}
              onSetItemCategory={setBucketItemCategory}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
