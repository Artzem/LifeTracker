import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { useFinance } from '@/hooks/useFinance'
import {
  GOAL_COLORS, fmtDecimal, fmtDay, fmtMonth, safeDay, BUCKET_CATEGORIES, bucketCategoryOf, guessBucketCategory,
  type BudgetBucket, type BucketItem, type BucketCategory,
} from '@/services/financeService'
import { Plus, X, Trash2, Check, ChevronDown } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'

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
        {fmtDay(item.date)}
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

const monthLabel = (key: string) => fmtMonth(key)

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
    // A cleared date field yields '', which would save an unreadable record.
    const date = safeDay(itemDate, format(new Date(), 'yyyy-MM-dd'))
    onAddItem(bucket.id, { amount: n, note, date })
    // Reveal where it landed — the month, and its category in either layout
    const monthKey = date.slice(0, 7)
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
        <button onClick={() => setExpanded(v => !v)} aria-expanded={expanded} className="flex-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-left min-w-0">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{bucket.name}</span>
          <span className="ml-auto flex flex-col items-end shrink-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total spent</span>
            <span className="text-lg font-bold tabular-nums" style={{ color: bucket.color }}>
              {fmtDecimal(total)}
            </span>
          </span>
          <ChevronDown size={13} className={cn('text-slate-300 transition-transform shrink-0', expanded && 'rotate-180')} />
        </button>
        <button onClick={() => onDelete(bucket.id)} aria-label={`Delete ${bucket.name}`} className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0">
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
  const { buckets, addBucket, deleteBucket, addBucketItem, deleteBucketItem, markBucketItemAdded, setBucketItemCategory, viewYear, isPastYear } = useFinance()
  const [addingBucket, setAddingBucket] = useState(false)
  const totalSpent = buckets.reduce(
    (total, bucket) => total + bucket.items.reduce((subtotal, item) => subtotal + item.amount, 0),
    0,
  )

  const handleAddToTracker = (bucketId: string, itemId: string, item: BucketItem) => {
    markBucketItemAdded(bucketId, itemId, {
      type: 'expense',
      amount: item.amount,
      category: 'ETC',
      // Older items may carry a blank date; a tracker row needs a real month.
      date: safeDay(item.date, format(new Date(), 'yyyy-MM-dd')),
      note: item.note || 'Trip/event expense',
    })
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-10">
      {/* ── Trips & Events ── */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Trips & Events</h1>
            <p className="text-sm text-slate-400 mt-0.5">Track expenses per event — won't affect your main balance</p>
          </div>
          {!isPastYear && <button onClick={() => setAddingBucket(v => !v)}
            className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white transition-colors">
            <Plus size={15} /> New Trip
          </button>}
        </div>

        <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900/50 bg-cyan-50 dark:bg-cyan-950/20 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total spent on trips & events in {viewYear}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-cyan-600 dark:text-cyan-400">{fmtDecimal(totalSpent)}</p>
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
            <p className="text-sm font-medium">{isPastYear ? `No trips in ${viewYear}.` : `No trips yet for ${viewYear} — create one to track expenses.`}</p>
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
