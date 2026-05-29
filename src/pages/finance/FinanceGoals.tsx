import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { useFinance } from '@/hooks/useFinance'
import { GOAL_COLORS, fmt, type FinanceGoal } from '@/services/financeService'
import { Plus, X, Trash2, Pencil, Check } from '@/components/ui/Icons'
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

// ── Main ──────────────────────────────────────────────────────────────────────

export const FinanceGoals: React.FC = () => {
  const { goals, addGoal, updateGoal, deleteGoal } = useFinance()
  const [adding, setAdding] = useState(false)

  const active    = goals.filter(g => g.currentAmount < g.targetAmount)
  const completed = goals.filter(g => g.currentAmount >= g.targetAmount)

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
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
        <div className="text-center py-16 text-slate-300 dark:text-slate-600">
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
  )
}
