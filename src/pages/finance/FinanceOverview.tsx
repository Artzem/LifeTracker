import React, { useState, useMemo } from 'react'
import { format, subMonths } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useFinance } from '@/hooks/useFinance'
import {
  monthlyTotals, spendingByCategory, incomeByCategory,
  last6MonthsData, categoryEmoji, fmt, fmtDecimal, fmtDay, safeDay, monthKey,
  type Transaction, type TransactionType, type RecurringTransaction, type FinanceCategory,
} from '@/services/financeService'
import { TrendingUp, TrendingDown, Plus, X, ArrowRight, Trash2, RotateCw, Pencil, Check, ChevronLeft, ChevronRight } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { NavLink } from 'react-router-dom'

// ── Quick-add form ────────────────────────────────────────────────────────────

const QuickAdd: React.FC<{
  defaultType: TransactionType
  incomeCats: FinanceCategory[]
  expenseCats: FinanceCategory[]
  onAdd: (tx: Omit<Transaction, 'id'>) => void
  onAddRecurring: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>, tx: Omit<Transaction, 'id'>) => void
  onClose: () => void
}> = ({ defaultType, incomeCats, expenseCats, onAdd, onAddRecurring, onClose }) => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [type, setType]       = useState<TransactionType>(defaultType)
  const [amount, setAmount]   = useState('')
  const [category, setCategory] = useState(
    defaultType === 'income' ? (incomeCats[0]?.value ?? '') : (expenseCats[0]?.value ?? '')
  )
  const [note, setNote]       = useState('')
  const [date, setDate]       = useState(today)
  const [recurring, setRecurring] = useState(false)

  const cats = type === 'income' ? incomeCats : expenseCats

  const switchType = (t: TransactionType) => {
    setType(t)
    setCategory(t === 'income' ? (incomeCats[0]?.value ?? '') : (expenseCats[0]?.value ?? ''))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(amount)
    if (!num || num <= 0) return
    const tx = { type, amount: num, category, date: safeDay(date, today), note: note.trim() }
    if (recurring) {
      onAddRecurring({ type, amount: num, category, note: note.trim() }, tx)
    } else {
      onAdd(tx)
    }
    setAmount(''); setNote(''); setRecurring(false)
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      onSubmit={submit}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"
    >
      {/* Type toggle */}
      <div className="flex gap-2">
        <button type="button" onClick={() => switchType('income')}
          className={cn('flex-1 py-2 rounded-xl text-sm font-bold transition-all',
            type === 'income' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200')}>
          + Income
        </button>
        <button type="button" onClick={() => switchType('expense')}
          className={cn('flex-1 py-2 rounded-xl text-sm font-bold transition-all',
            type === 'expense' ? 'bg-rose-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200')}>
          − Expense
        </button>
      </div>

      {/* Amount + category */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">$</span>
          <input autoFocus type="number" min="0" step="0.01" placeholder="0.00"
            value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700 cursor-pointer">
          {cats.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.value}</option>)}
        </select>
      </div>

      {/* Note + date */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input type="text" placeholder="Note (e.g. Netflix, Salary…)"
          value={note} onChange={e => setNote(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300" />
        {!recurring && (
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700" />
        )}
      </div>

      {/* Repeat monthly toggle */}
      <button type="button" onClick={() => setRecurring(v => !v)}
        className={cn(
          'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all',
          recurring
            ? 'border-violet-400 bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:border-violet-300 hover:text-violet-500'
        )}>
        <RotateCw size={14} className={recurring ? 'text-violet-500' : 'text-slate-400'} />
        Repeat every month on the 1st
        {recurring && <span className="ml-auto text-[10px] font-bold bg-violet-500 text-white px-1.5 py-0.5 rounded-full">ON</span>}
      </button>

      <div className="flex gap-2">
        <button type="submit"
          className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors">
          {recurring ? 'Add + Set Recurring' : 'Add'}
        </button>
        <button type="button" onClick={onClose}
          className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm transition-colors hover:bg-slate-200 dark:hover:bg-slate-700">
          Cancel
        </button>
      </div>
    </motion.form>
  )
}

// ── Setup card ────────────────────────────────────────────────────────────────

const SetupCard: React.FC<{
  onSetup: (balance: number, income: number, date: string) => void
}> = ({ onSetup }) => {
  const [balance, setBalance] = useState('')
  const today = format(new Date(), 'yyyy-MM-dd')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const b = parseFloat(balance)
    if (!b) return
    onSetup(b, 0, today)
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={submit}
      className="bg-gradient-to-br from-violet-600 to-violet-800 rounded-2xl p-6 text-white space-y-4"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-200 mb-1">Welcome to Finance</p>
        <h2 className="text-lg font-bold">What's your current bank balance?</h2>
        <p className="text-sm text-violet-200 mt-1">This is your starting point as of today. Everything you add from here gets tracked on top of this.</p>
      </div>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-300 font-bold text-lg">$</span>
        <input autoFocus type="number" step="0.01" min="0" placeholder="8297.21"
          value={balance} onChange={e => setBalance(e.target.value)}
          className="w-full pl-9 pr-4 py-3.5 rounded-xl bg-white/10 text-white placeholder:text-violet-300 text-lg font-bold outline-none border border-white/20 focus:border-white/60" />
      </div>
      <button type="submit"
        className="w-full py-3 rounded-xl bg-white text-violet-700 font-bold text-sm hover:bg-violet-50 transition-colors">
        Start Tracking →
      </button>
    </motion.form>
  )
}

// ── Chart tooltip ─────────────────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">{p.name}: {fmt(p.value)}</p>
      ))}
    </div>
  )
}

// ── Category detail slide-over ────────────────────────────────────────────────

const CategoryDetail: React.FC<{
  category: string
  incomeCategories: FinanceCategory[]
  expenseCategories: FinanceCategory[]
  type: TransactionType
  month: string
  transactions: Transaction[]
  onClose: () => void
  onDelete: (id: string) => void
  onEdit: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void
  onAdd: (tx: Omit<Transaction, 'id'>) => void
  readOnly?: boolean
}> = ({ category, type, incomeCategories, expenseCategories, month, transactions, onClose, onDelete, onEdit, onAdd, readOnly }) => {
  const items = transactions
    .filter(t => t.type === type && t.category === category && monthKey(t.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date))

  const total = items.reduce((s, t) => s + t.amount, 0)

  const [editingId, setEditingId]   = useState<string | null>(null)
  const [editAmount, setEditAmount] = useState('')
  const [editNote, setEditNote]     = useState('')
  const [editDate, setEditDate]     = useState('')

  const [adding, setAdding]     = useState(false)
  const [addAmount, setAddAmount] = useState('')
  const [addNote, setAddNote]   = useState('')
  const [addDate, setAddDate]   = useState(format(new Date(), 'yyyy-MM-dd'))

  const openEdit = (tx: Transaction) => {
    setEditingId(tx.id)
    setEditAmount(tx.amount.toString())
    setEditNote(tx.note)
    setEditDate(tx.date)
  }

  const saveEdit = () => {
    if (!editingId) return
    const n = parseFloat(editAmount)
    if (!n || n <= 0) return
    onEdit(editingId, { amount: n, note: editNote.trim(), date: safeDay(editDate, format(new Date(), 'yyyy-MM-dd')) })
    setEditingId(null)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const n = parseFloat(addAmount)
    if (!n || n <= 0) return
    onAdd({ type, amount: n, category, note: addNote.trim(), date: safeDay(addDate, format(new Date(), 'yyyy-MM-dd')) })
    setAddAmount('')
    setAddNote('')
    setAdding(false)
  }

  const isIncome = type === 'income'
  const emoji = categoryEmoji(type, category, incomeCategories, expenseCategories)
  const actionColor = isIncome ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'
  const focusColor = isIncome ? 'focus:border-emerald-400' : 'focus:border-rose-400'

  return (
    <motion.div
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="absolute inset-0 bg-slate-50 dark:bg-slate-950 z-20 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={onClose}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium transition-colors">
            <ChevronLeft size={16} /> Back
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center text-3xl', isIncome ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-rose-50 dark:bg-rose-950/30')}>
            {emoji}
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">{category}</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {fmt(total)} {isIncome ? 'earned' : 'spent'} · {items.length} transaction{items.length !== 1 ? 's' : ''} this month
            </p>
          </div>
        </div>

        {/* Add transaction button */}
        {!adding && !readOnly && (
          <button onClick={() => setAdding(true)}
            className={cn('flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors', actionColor)}>
            <Plus size={14} /> {isIncome ? 'Add Income' : 'Add Expense'}
          </button>
        )}

        {/* Add form */}
        <AnimatePresence>
          {adding && (
            <motion.form
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              onSubmit={handleAdd}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{emoji} Add to {category}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">$</span>
                  <input autoFocus type="number" min="0" step="0.01" placeholder="0.00"
                    value={addAmount} onChange={e => setAddAmount(e.target.value)}
                    className={cn('w-full pl-7 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700', focusColor)} />
                </div>
                <input type="text" placeholder="Note (optional)"
                  value={addNote} onChange={e => setAddNote(e.target.value)}
                  className={cn('flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 placeholder:text-slate-300', focusColor)} />
                <input type="date" value={addDate} onChange={e => setAddDate(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700" />
              </div>
              <div className="flex gap-2">
                <button type="submit"
                  className={cn('flex-1 py-2.5 rounded-xl text-white text-sm font-bold transition-colors', actionColor)}>Add</button>
                <button type="button" onClick={() => setAdding(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm transition-colors hover:bg-slate-200 dark:hover:bg-slate-700">Cancel</button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Transaction list */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/60">
          {items.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">No {isIncome ? 'income' : 'expenses'} in {category} this month.</p>
          ) : (
            items.map(tx => (
              <div key={tx.id} className="group px-5 py-3">
                {editingId === tx.id ? (
                  <div className="flex flex-col sm:flex-row gap-2 py-1">
                    <div className="relative w-32 flex-shrink-0">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">$</span>
                      <input autoFocus type="number" min="0" step="0.01"
                        value={editAmount} onChange={e => setEditAmount(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null) }}
                        className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
                    </div>
                    <input type="text" placeholder="Note"
                      value={editNote} onChange={e => setEditNote(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null) }}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300" />
                    <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)}
                      className="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700" />
                    <button type="button" onClick={saveEdit}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 flex-shrink-0">
                      <Check size={13} />
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}
                      className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-600 flex-shrink-0">
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{tx.note || category}</p>
                      <p className="text-[11px] text-slate-400">{fmtDay(tx.date)}</p>
                    </div>
                    <span className={cn('text-sm font-bold tabular-nums', tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
                      {tx.type === 'income' ? '+' : '−'}{fmtDecimal(tx.amount)}
                    </span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(tx)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors">
                        <Pencil size={12} />
                      </button>
                      <button onClick={() => onDelete(tx.id)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ── Manage categories slide-over ──────────────────────────────────────────────

const EMOJI_OPTIONS = [
  '💼','🎁','💰','🍽️','💻','🏠','📈','⚡','🛍️','🎸',
  '🍔','🔔','🚗','👕','🏢','📦','✈️','🏋️','🎮','💊',
  '🎭','🏆','🤝','🎓','🏄','🎯','🛒','🏕️','🎊','💸',
]

// Monthly subscriptions: adding one charges it today (even mid-month) and
// then automatically on the 1st of every following month.
const SubscriptionsManager: React.FC<{
  recurring: RecurringTransaction[]
  expenseCategories: FinanceCategory[]
  incomeCategories: FinanceCategory[]
  onAdd: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>, tx: Omit<Transaction, 'id'>) => void
  onRemove: (id: string) => void
}> = ({ recurring, expenseCategories, incomeCategories, onAdd, onRemove }) => {
  const defaultCategory = expenseCategories.find(c => c.value === 'Subscriptions')?.value ?? expenseCategories[0]?.value ?? 'Subscriptions'
  const [name, setName]         = useState('')
  const [amount, setAmount]     = useState('')
  const [picked, setCategory]   = useState(defaultCategory)
  // Fall back if the picked category was deleted on this same screen.
  const category  = expenseCategories.some(c => c.value === picked) ? picked : defaultCategory
  const thisMonth = format(new Date(), 'yyyy-MM')
  const subscriptions = recurring.filter(r => r.type === 'expense')
  const nextFirst = format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1), 'MMM d')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Math.round(parseFloat(amount) * 100) / 100
    if (!name.trim() || !Number.isFinite(num) || num <= 0) return
    const r = { type: 'expense' as const, amount: num, category, note: name.trim() }
    onAdd(r, { ...r, date: format(new Date(), 'yyyy-MM-dd') })
    setName(''); setAmount('')
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Subscriptions</p>
        <p className="text-[11px] text-slate-400 mt-1">Charged today when added, then automatically on the 1st of each month.</p>
      </div>
      {subscriptions.length === 0
        ? <p className="text-sm text-slate-400">No subscriptions yet.</p>
        : <div className="divide-y divide-slate-100 dark:divide-slate-800">{subscriptions.map(r => (
            <div key={r.id} className="flex items-center gap-3 py-2.5">
              <span className="text-lg">{categoryEmoji(r.type, r.category, incomeCategories, expenseCategories)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{r.note || r.category}</p>
                <p className="text-[10px] text-slate-400">{r.category} · {r.appliedMonths.includes(thisMonth) ? `charged this month · next ${nextFirst}` : 'charges on next load'}</p>
              </div>
              <span className={cn('text-sm font-bold tabular-nums', r.type === 'income' ? 'text-emerald-500' : 'text-rose-500')}>{r.type === 'income' ? '+' : '−'}{fmt(r.amount)}/mo</span>
              <button aria-label={`Remove ${r.note || r.category}`} onClick={() => onRemove(r.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30">
                <Trash2 size={14} />
              </button>
            </div>
          ))}</div>}
      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
        <input type="text" placeholder="Name (e.g. Spotify)" value={name} onChange={e => setName(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300 dark:placeholder:text-slate-600" />
        <div className="relative sm:w-28">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">$</span>
          <input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full pl-7 pr-2 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Category"
          className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700">
          {expenseCategories.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.value}</option>)}
        </select>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors">Add</button>
      </form>
    </div>
  )
}

const ManageCategories: React.FC<{
  incomeCategories: FinanceCategory[]
  expenseCategories: FinanceCategory[]
  onAdd: (type: TransactionType, cat: FinanceCategory) => void
  onRemove: (type: TransactionType, value: string) => void
  onClose: () => void
  subscriptions?: React.ReactNode
}> = ({ incomeCategories, expenseCategories, onAdd, onRemove, onClose, subscriptions }) => {
  const [tab, setTab]       = useState<TransactionType>('income')
  const [newName, setNewName] = useState('')
  const [newEmoji, setNewEmoji] = useState('💼')

  const cats = tab === 'income' ? incomeCategories : expenseCategories

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAdd(tab, { value: newName.trim(), emoji: newEmoji })
    setNewName('')
  }

  return (
    <motion.div
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="absolute inset-0 bg-slate-50 dark:bg-slate-950 z-20 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <button onClick={onClose}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-medium transition-colors">
          <ChevronLeft size={16} /> Back
        </button>

        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">Manage Categories</h1>

        {subscriptions}

        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-fit">
          {(['income', 'expense'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn('px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-all',
                tab === t
                  ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300')}>
              {t}
            </button>
          ))}
        </div>

        {/* Category list */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
          {cats.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No categories yet</p>
          ) : cats.map(cat => (
            <div key={cat.value} className="flex items-center gap-3 px-5 py-3.5 group border-b border-slate-50 dark:border-slate-800/60 last:border-0">
              <span className="text-xl">{cat.emoji}</span>
              <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-300">{cat.value}</span>
              {cats.length > 1 && (
                <button onClick={() => onRemove(tab, cat.value)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30">
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Add new */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Add {tab} category</p>
          <div className="flex flex-wrap gap-1.5">
            {EMOJI_OPTIONS.map(e => (
              <button key={e} type="button" onClick={() => setNewEmoji(e)}
                className={cn('w-9 h-9 rounded-lg text-xl flex items-center justify-center transition-all',
                  newEmoji === e ? 'bg-violet-100 dark:bg-violet-900/40 ring-2 ring-violet-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800')}>
                {e}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <input type="text" placeholder="Category name"
              value={newName} onChange={e => setNewName(e.target.value)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300 dark:placeholder:text-slate-600" />
            <button type="submit"
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors">
              Add
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

// Remount per viewed year so month navigators restart inside that year.
export const FinanceOverview: React.FC = () => {
  const { viewYear } = useFinance()
  return <FinanceOverviewYear key={viewYear} />
}

const FinanceOverviewYear: React.FC = () => {
  const {
    data, transactions, allTransactions, recurring, startingBalance, startingBalanceDate, viewYear, isPastYear,
    budgets, incomeCategories, expenseCategories,
    addTransaction, addTransactions, deleteTransaction, editTransaction,
    addRecurring, addRecurringAndTransaction, deleteRecurring, addCategory, removeCategory, setupBalance,
  } = useFinance()

  const [quickAdd, setQuickAdd]                 = useState<TransactionType | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedCategoryType, setSelectedCategoryType] = useState<TransactionType>('expense')
  const [managingCategories, setManagingCategories] = useState(false)
  const [editingBalance, setEditingBalance]     = useState(false)
  const [balanceInput, setBalanceInput]         = useState('')

  // A past year is shown as of its December; the current year as of today.
  const anchor     = useMemo(() => isPastYear ? new Date(viewYear, 11, 1) : new Date(), [isPastYear, viewYear])
  const today      = format(anchor, 'yyyy-MM')
  const todayFull  = format(new Date(), 'yyyy-MM-dd')
  const monthLabel = format(anchor, 'MMMM yyyy')

  // Anyone with records from an earlier year is already set up; a new year just starts at $0.
  const isSetup    = isPastYear || startingBalance > 0 || allTransactions.length > 0 || !!data.startingBalanceDate || data.startingBalance > 0 || data.buckets.length > 0
  const yearTotals = useMemo(() => ({
    income:  transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    expense: transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
  }), [transactions])
  const balance    = useMemo(() => {
    const inc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const exp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    return startingBalance + inc - exp
  }, [transactions, startingBalance])

  const monthly    = useMemo(() => isPastYear ? yearTotals : monthlyTotals(transactions, today), [isPastYear, yearTotals, transactions, today])
  const chartData  = useMemo(() => last6MonthsData(transactions, anchor), [transactions, anchor])
  const recent     = useMemo(() => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5), [transactions])

  // Month navigator for the spending breakdown panel
  const [viewMonthDate, setViewMonthDate] = useState(() => anchor)
  const viewMonth      = `${viewMonthDate.getFullYear()}-${String(viewMonthDate.getMonth() + 1).padStart(2, '0')}`
  const viewMonthLabel = format(viewMonthDate, 'MMMM yyyy')
  const isCurrentMonth = viewMonth === today
  // Months stay inside the viewed year; other years are reached from Settings.
  const prevViewMonth  = () => setViewMonthDate(d => d.getMonth() === 0 ? d : new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const nextViewMonth  = () => setViewMonthDate(d => d.getMonth() === 11 ? d : new Date(d.getFullYear(), d.getMonth() + 1, 1))

  const [spendingView, setSpendingView] = useState<'expense' | 'income'>('expense')
  const categories       = useMemo(() => spendingByCategory(transactions, viewMonth), [transactions, viewMonth])
  const incomeCategories2 = useMemo(() => incomeByCategory(transactions, viewMonth), [transactions, viewMonth])
  const viewMonthTotals  = useMemo(() => monthlyTotals(transactions, viewMonth), [transactions, viewMonth])

  // Subscriptions from last month not yet in current month
  const lastMonth = useMemo(() => format(subMonths(new Date(), 1), 'yyyy-MM'), [])
  // Read from every year: in January last month's subscriptions sit in December of last year.
  const lastMonthSubs = useMemo(() =>
    allTransactions.filter(t => t.category === 'Subscriptions' && monthKey(t.date) === lastMonth),
    [allTransactions, lastMonth]
  )
  const thisMonthSubs = useMemo(() =>
    transactions.filter(t => t.category === 'Subscriptions' && monthKey(t.date) === today),
    [transactions, today]
  )
  const hasMissingSubs = !isPastYear && lastMonthSubs.length > 0 && thisMonthSubs.length < lastMonthSubs.length

  const copySubsToThisMonth = () => {
    const firstOfMonth = todayFull.slice(0, 7) + '-01'
    addTransactions(lastMonthSubs.map(t => ({
      type: t.type, amount: t.amount, category: t.category, note: t.note, date: firstOfMonth,
    })))
  }

  const handleQuickAdd = (tx: Omit<Transaction, 'id'>) => {
    addTransaction(tx)
    setQuickAdd(null)
  }

  const handleSetup = (bal: number, _inc: number, date: string) => {
    setupBalance(bal, date)
  }

  return (
    <div className="relative overflow-hidden">
    <AnimatePresence>
      {selectedCategory && (
        <CategoryDetail
          category={selectedCategory}
          type={selectedCategoryType}
          incomeCategories={incomeCategories}
          expenseCategories={expenseCategories}
          month={viewMonth}
          transactions={transactions}
          onClose={() => setSelectedCategory(null)}
          onDelete={deleteTransaction}
          onEdit={editTransaction}
          onAdd={tx => { addTransaction(tx) }}
          readOnly={isPastYear}
        />
      )}
      {managingCategories && (
        <ManageCategories
          incomeCategories={incomeCategories}
          expenseCategories={expenseCategories}
          onAdd={addCategory}
          onRemove={removeCategory}
          onClose={() => setManagingCategories(false)}
          subscriptions={!isPastYear && <SubscriptionsManager recurring={recurring} incomeCategories={incomeCategories} expenseCategories={expenseCategories}
            onAdd={addRecurringAndTransaction} onRemove={deleteRecurring} />}
        />
      )}
    </AnimatePresence>
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-6">

      {/* Setup card — shown if never configured */}
      {!isSetup && (
        <SetupCard onSetup={handleSetup} />
      )}

      {/* ── Balance hero ── */}
      <div className={cn(
        'rounded-2xl p-6',
        balance >= 0
          ? 'bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-800 dark:to-slate-900'
          : 'bg-gradient-to-br from-rose-900 to-rose-800'
      )}>
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{isPastYear ? `${viewYear} · whole year` : 'This Month · from $0'}</p>
          <p className="text-[11px] text-slate-500 mb-1">{isPastYear ? 'History' : monthLabel}</p>
          <p className={cn('text-4xl font-black tracking-tight',
            monthly.income - monthly.expense >= 0 ? 'text-emerald-400' : 'text-rose-300'
          )}>
            {monthly.income - monthly.expense >= 0 ? '+' : ''}{fmtDecimal(monthly.income - monthly.expense)}
          </p>
          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-xs text-emerald-400">+{fmt(monthly.income)} in</span>
            <span className="text-xs text-rose-400">−{fmt(monthly.expense)} out</span>
          </div>
          {/* Overall balance row */}
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-3 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Overall</span>
            <span className="text-sm font-bold text-white tabular-nums">{fmtDecimal(balance)}</span>
            {isPastYear ? null : editingBalance ? (
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">$</span>
                  <input autoFocus type="number" step="0.01" min="0"
                    placeholder="6510.00" value={balanceInput}
                    onChange={e => setBalanceInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        const n = parseFloat(balanceInput)
                        if (n > 0) { setupBalance(n, todayFull); setBalanceInput('') }
                        setEditingBalance(false)
                      }
                      if (e.key === 'Escape') setEditingBalance(false)
                    }}
                    className="pl-5 pr-2 py-1 rounded-lg bg-white/10 text-white text-xs outline-none border border-white/30 focus:border-white/60 w-28"
                  />
                </div>
                <button onClick={() => {
                  const n = parseFloat(balanceInput)
                  if (n > 0) { setupBalance(n, todayFull); setBalanceInput('') }
                  setEditingBalance(false)
                }} className="p-1 rounded-lg bg-white/20 hover:bg-white/30 text-white">
                  <Check size={12} />
                </button>
                <button onClick={() => setEditingBalance(false)} className="p-1 text-slate-400 hover:text-white">
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button onClick={() => { setBalanceInput(''); setEditingBalance(true) }}
                className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-white transition-colors px-1.5 py-0.5 rounded hover:bg-white/10">
                <Pencil size={9} /> {startingBalanceDate ? `from ${fmt(startingBalance)} · edit` : 'Set bank balance'}
              </button>
            )}
          </div>
        </div>

        {/* Quick-add buttons (hidden for past years: new entries are dated today) */}
        {!isPastYear && <>
        <div className="flex gap-3">
          <button
            onClick={() => setQuickAdd(quickAdd === 'income' ? null : 'income')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all',
              quickAdd === 'income'
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30'
            )}
          >
            <Plus size={16} /> Add Income
          </button>
          <button
            onClick={() => setQuickAdd(quickAdd === 'expense' ? null : 'expense')}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all',
              quickAdd === 'expense'
                ? 'bg-rose-500 text-white'
                : 'bg-white/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30'
            )}
          >
            <Plus size={16} /> Add Expense
          </button>
        </div>
        <button onClick={() => setManagingCategories(true)}
          className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors mt-1 self-start">
          ⚙ Manage categories
        </button>
        </>}
      </div>

      {/* Quick-add form */}
      <AnimatePresence>
        {quickAdd && (
          <QuickAdd
            key={quickAdd}
            defaultType={quickAdd}
            incomeCats={incomeCategories}
            expenseCats={expenseCategories}
            onAdd={handleQuickAdd}
            onAddRecurring={(r, tx) => { addRecurringAndTransaction(r, tx); setQuickAdd(null) }}
            onClose={() => setQuickAdd(null)}
          />
        )}
      </AnimatePresence>

      {/* ── Recurring transactions ── */}
      {recurring.length > 0 && !isPastYear && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-3">
            <RotateCw size={14} className="text-violet-500" />
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Monthly Recurring</h2>
            <span className="text-[10px] text-slate-400 ml-1">auto-applies on the 1st</span>
          </div>
          <div className="space-y-2">
            {recurring.map(r => {
              const appliedThisMonth = r.appliedMonths.includes(monthKey(todayFull))
              return (
                <div key={r.id} className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0 group">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm flex-shrink-0">
                    {categoryEmoji(r.type, r.category, incomeCategories, expenseCategories)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{r.note || r.category}</p>
                    <p className="text-[10px] text-slate-400">{r.category} · every 1st</p>
                  </div>
                  <span className={cn('text-sm font-bold tabular-nums', r.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
                    {r.type === 'income' ? '+' : '−'}{fmt(r.amount)}
                  </span>
                  {appliedThisMonth
                    ? <span className="text-[10px] text-emerald-500 font-semibold bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-full">✓ Applied</span>
                    : <span className="text-[10px] text-amber-500 font-semibold bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded-full">Pending</span>
                  }
                  <button aria-label={`Remove ${r.note || r.category}`} onClick={() => deleteRecurring(r.id)}
                    className="[@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity p-1 text-slate-300 hover:text-rose-400">
                    <Trash2 size={13} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Subscriptions copy prompt ── */}
      {hasMissingSubs && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-2xl p-4 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              🔔 {lastMonthSubs.length} subscription{lastMonthSubs.length > 1 ? 's' : ''} from last month not in {format(new Date(), 'MMMM')}
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
              {lastMonthSubs.map(t => t.note || t.category).join(', ')} · {fmt(lastMonthSubs.reduce((s, t) => s + t.amount, 0))} total
            </p>
          </div>
          <button onClick={copySubsToThisMonth}
            className="flex-shrink-0 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors">
            Add to {format(new Date(), 'MMM')}
          </button>
        </div>
      )}

      {/* ── Budget goals ── */}
      {Object.keys(budgets).length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">Budget Goals</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">50/30/20 rule · updates as you spend</p>
            </div>
            <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 dark:bg-violet-950/30 px-2 py-1 rounded-full">{monthLabel}</span>
          </div>
          <div className="space-y-3">
            {expenseCategories.map(cat => {
              const budget  = budgets[cat.value] ?? 0
              const spent   = categories.find(c => c.category === cat.value)?.amount ?? 0
              const pct     = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0
              const over    = spent > budget && budget > 0
              const warning = pct >= 80 && !over
              return (
                <div key={cat.value}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-600 dark:text-slate-400">{cat.emoji} {cat.value}</span>
                    <div className="flex items-center gap-2">
                      <span className={cn('text-xs font-semibold', over ? 'text-rose-500' : warning ? 'text-amber-500' : 'text-slate-500')}>
                        {fmt(spent)}
                      </span>
                      <span className="text-[10px] text-slate-300">/ {fmt(budget)}</span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={cn('h-full rounded-full', over ? 'bg-rose-500' : warning ? 'bg-amber-400' : 'bg-emerald-500')}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}


      {/* ── 6-month chart + category breakdown ── */}
      {transactions.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">Last 6 Months</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={10} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  height={52}
                  tick={(props: any) => {
                    const { x, y, payload } = props
                    const d = chartData.find(item => item.month === payload.value)
                    const net = d?.net ?? 0
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text x={0} y={0} dy={14} textAnchor="middle" fill="#94a3b8" fontSize={11}>{payload.value}</text>
                        <text x={0} y={0} dy={28} textAnchor="middle"
                          fill={net > 0 ? '#10b981' : net < 0 ? '#f43f5e' : '#64748b'}
                          fontSize={9} fontWeight="bold">
                          {net === 0 ? '—' : (net > 0 ? '+' : '') + fmt(net)}
                        </text>
                      </g>
                    )
                  }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4,4,0,0]} />
                <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5 flex flex-col">
            {/* Header with month nav */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                <button onClick={() => setSpendingView('expense')}
                  className={cn('px-2.5 py-1 rounded-md text-[11px] font-bold transition-all',
                    spendingView === 'expense' ? 'bg-white dark:bg-slate-700 text-rose-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300')}>
                  Expenses
                </button>
                <button onClick={() => setSpendingView('income')}
                  className={cn('px-2.5 py-1 rounded-md text-[11px] font-bold transition-all',
                    spendingView === 'income' ? 'bg-white dark:bg-slate-700 text-emerald-500 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300')}>
                  Income
                </button>
              </div>
              <div className="flex items-center gap-0.5">
                <button onClick={prevViewMonth}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
                  <ChevronLeft size={14} />
                </button>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 w-24 text-center">{viewMonthLabel}</span>
                <button onClick={nextViewMonth} disabled={isCurrentMonth}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors disabled:opacity-25 disabled:cursor-not-allowed">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
            {/* Month totals summary */}
            <div className="flex justify-between text-[11px] font-semibold mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-emerald-500">+{fmt(viewMonthTotals.income)}</span>
              <span className="text-rose-400">−{fmt(viewMonthTotals.expense)}</span>
              <span className={viewMonthTotals.net >= 0 ? 'text-emerald-500' : 'text-rose-400'}>
                {viewMonthTotals.net >= 0 ? '+' : ''}{fmt(viewMonthTotals.net)} net
              </span>
            </div>
            {/* Category list — all categories, scrollable */}
            {(() => {
              const isIncome = spendingView === 'income'
              const list = isIncome ? incomeCategories2 : categories
              const total = isIncome ? viewMonthTotals.income : viewMonthTotals.expense
              const barColor = isIncome ? 'bg-emerald-400 dark:bg-emerald-500' : 'bg-rose-400 dark:bg-rose-500'
              const hoverColor = isIncome ? 'group-hover/cat:text-emerald-500' : 'group-hover/cat:text-rose-500'
              const emptyLabel = isIncome ? 'No income in' : 'No expenses in'
              return list.length === 0
                ? <p className="text-xs text-slate-400 text-center mt-8">{emptyLabel} {viewMonthLabel}</p>
                : <div className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
                    {list.map(({ category, amount }) => {
                      const pct = total > 0 ? (amount / total) * 100 : 0
                      return (
                        <button key={category} onClick={() => { setSelectedCategory(category); setSelectedCategoryType(spendingView) }}
                          className="w-full text-left group/cat hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 py-1 rounded-lg transition-colors">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-slate-600 dark:text-slate-400 group-hover/cat:text-slate-800 dark:group-hover/cat:text-slate-200 transition-colors">
                              {categoryEmoji(spendingView, category, incomeCategories, expenseCategories)} {category}
                            </span>
                            <span className={cn('text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors tabular-nums', hoverColor)}>
                              {fmt(amount)}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className={cn('h-full rounded-full', barColor)} style={{ width: `${pct}%` }} />
                          </div>
                        </button>
                      )
                    })}
                  </div>
            })()}
          </div>
        </div>
      )}

      {/* ── Recent transactions ── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Recent Transactions</h2>
          <NavLink to="/finance/transactions"
            className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 font-medium">
            See all <ArrowRight size={12} />
          </NavLink>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-300 dark:text-slate-600 py-4 text-center">
            No transactions yet — use the buttons above to add your first one.
          </p>
        ) : (
          recent.map(tx => (
            <div key={tx.id} className="flex items-center gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-base flex-shrink-0">
                {categoryEmoji(tx.type, tx.category, incomeCategories, expenseCategories)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{tx.note || tx.category}</p>
                <p className="text-[11px] text-slate-400">{tx.category} · {fmtDay(tx.date, 'MMM d')}</p>
              </div>
              <span className={cn('text-sm font-bold tabular-nums', tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
                {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
              </span>
            </div>
          ))
        )}
      </div>

    </div>
    </div>
  )
}
