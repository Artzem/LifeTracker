import React, { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'
import { useFinance } from '@/hooks/useFinance'
import {
  categoryEmoji, fmt, fmtDay, safeDay, monthKey,
  type Transaction, type TransactionType, type FinanceCategory,
} from '@/services/financeService'
import { Plus, X, ChevronLeft, ChevronRight, Trash2, Pencil, Check } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'

// ── Add form ──────────────────────────────────────────────────────────────────

const AddForm: React.FC<{
  incomeCats: FinanceCategory[]
  expenseCats: FinanceCategory[]
  onAdd: (tx: Omit<Transaction, 'id'>) => void
  onClose: () => void
}> = ({ incomeCats, expenseCats, onAdd, onClose }) => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [type, setType]         = useState<TransactionType>('expense')
  const [amount, setAmount]     = useState('')
  const [category, setCategory] = useState(expenseCats[0]?.value ?? '')
  const [date, setDate]         = useState(today)
  const [note, setNote]         = useState('')

  const cats = type === 'income' ? incomeCats : expenseCats

  const handleTypeSwitch = (t: TransactionType) => {
    setType(t)
    setCategory(t === 'income' ? (incomeCats[0]?.value ?? '') : (expenseCats[0]?.value ?? ''))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(amount)
    if (!num || num <= 0) return
    onAdd({ type, amount: num, category, date: safeDay(date, today), note: note.trim() })
    setAmount(''); setNote('')
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      onSubmit={submit}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-violet-200 dark:border-violet-800/50 p-5 space-y-4"
    >
      {/* Income / Expense toggle */}
      <div className="flex gap-2">
        <button type="button" onClick={() => handleTypeSwitch('income')}
          className={cn(
            'flex-1 py-2 rounded-xl text-sm font-semibold transition-all',
            type === 'income'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          )}>
          + Income
        </button>
        <button type="button" onClick={() => handleTypeSwitch('expense')}
          className={cn(
            'flex-1 py-2 rounded-xl text-sm font-semibold transition-all',
            type === 'expense'
              ? 'bg-rose-500 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          )}>
          − Expense
        </button>
      </div>

      {/* Amount + date row */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">$</span>
          <input
            autoFocus
            type="number" step="0.01" min="0" placeholder="0.00"
            value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 dark:focus:border-violet-600"
          />
        </div>
        <input
          type="date" value={date} onChange={e => setDate(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400"
        />
      </div>

      {/* Category + Note row */}
      <div className="flex gap-3">
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 cursor-pointer">
          {cats.map(c => (
            <option key={c.value} value={c.value}>{c.emoji} {c.value}</option>
          ))}
        </select>
        <input
          type="text" placeholder="Note (optional)"
          value={note} onChange={e => setNote(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300 dark:placeholder:text-slate-600"
        />
      </div>

      <div className="flex gap-2">
        <button type="submit"
          className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors">
          Add Transaction
        </button>
        <button type="button" onClick={onClose}
          className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm transition-colors">
          Cancel
        </button>
      </div>
    </motion.form>
  )
}

// ── Transaction row ───────────────────────────────────────────────────────────

const TxRow: React.FC<{
  tx: Transaction
  incomeCats: FinanceCategory[]
  expenseCats: FinanceCategory[]
  onDelete: (id: string) => void
  onEdit: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void
}> = ({ tx, incomeCats, expenseCats, onDelete, onEdit }) => {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount]   = useState(String(tx.amount))
  const [category, setCategory] = useState(tx.category)
  const [note, setNote]       = useState(tx.note)
  const [date, setDate]       = useState(tx.date)
  const cats = tx.type === 'income' ? incomeCats : expenseCats

  const save = () => {
    onEdit(tx.id, { amount: parseFloat(amount) || tx.amount, category, note, date: safeDay(date, tx.date) })
    setEditing(false)
  }

  if (editing) return (
    <motion.div layout className="py-3 border-b border-violet-100 dark:border-violet-800/40 space-y-2.5">
      {/* Category + Note */}
      <div className="flex gap-2">
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 cursor-pointer">
          {cats.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.value}</option>)}
        </select>
        <input value={note} onChange={e => setNote(e.target.value)}
          placeholder="Note"
          className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300" />
      </div>
      {/* Amount + Date */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">$</span>
          <input type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)}
            className="w-full pl-7 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
        </div>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400" />
      </div>
      {/* Actions */}
      <div className="flex gap-2">
        <button onClick={save}
          className="flex items-center gap-1.5 flex-1 justify-center py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors">
          <Check size={14} /> Save
        </button>
        <button onClick={() => setEditing(false)}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
          Cancel
        </button>
      </div>
    </motion.div>
  )

  return (
    <motion.div
      layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className="group flex items-center gap-3 py-3 border-b border-slate-100 dark:border-slate-800/60 last:border-0"
    >
      <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg flex-shrink-0">
        {categoryEmoji(tx.type, tx.category, incomeCats, expenseCats)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
          {tx.note || tx.category}
        </p>
        <p className="text-[11px] text-slate-400">{tx.category} · {fmtDay(tx.date)}</p>
      </div>
      <span className={cn(
        'text-sm font-bold tabular-nums',
        tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
      )}>
        {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
      </span>
      <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)}
          className="p-1.5 rounded-lg text-slate-300 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30">
          <Pencil size={13} />
        </button>
        <button onClick={() => onDelete(tx.id)}
          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30">
          <Trash2 size={13} />
        </button>
      </div>
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

// Remount per viewed year so the month navigator restarts inside that year.
export const Transactions: React.FC = () => {
  const { viewYear } = useFinance()
  return <TransactionsYear key={viewYear} />
}

const TransactionsYear: React.FC = () => {
  const { transactions, addTransaction, deleteTransaction, editTransaction, incomeCategories, expenseCategories, viewYear, isPastYear } = useFinance()
  const [adding, setAdding] = useState(false)
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const [viewDate, setViewDate] = useState(() => isPastYear ? new Date(viewYear, 11, 1) : new Date())
  const currentMonth = monthKey(format(viewDate, 'yyyy-MM-dd'))

  // Months stay inside the viewed year; other years are reached from Settings.
  const prevMonth = () => setViewDate(d => d.getMonth() === 0 ? d : new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const nextMonth = () => setViewDate(d => d.getMonth() === 11 ? d : new Date(d.getFullYear(), d.getMonth() + 1, 1))

  const handleTypeFilter = (t: 'all' | TransactionType) => {
    setFilterType(t)
    setFilterCategory('all')
  }

  const categoryOptions = useMemo(() => {
    if (filterType === 'income') return incomeCategories
    if (filterType === 'expense') return expenseCategories
    return [...incomeCategories, ...expenseCategories]
  }, [filterType, incomeCategories, expenseCategories])

  const filtered = useMemo(() => {
    return transactions
      .filter(t => monthKey(t.date) === currentMonth)
      .filter(t => filterType === 'all' || t.type === filterType)
      .filter(t => filterCategory === 'all' || t.category === filterCategory)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [transactions, currentMonth, filterType, filterCategory])

  const monthIncome  = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const monthExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Transactions</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {fmt(monthIncome)} in · {fmt(monthExpense)} out
          </p>
        </div>
        {!isPastYear && <button onClick={() => setAdding(v => !v)}
          className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white transition-colors">
          <Plus size={15} /> Add
        </button>}
      </div>

      {/* Add form */}
      <AnimatePresence initial={false}>
        {adding && (
          <AddForm
            incomeCats={incomeCategories}
            expenseCats={expenseCategories}
            onAdd={tx => { addTransaction(tx); setAdding(false) }}
            onClose={() => setAdding(false)}
          />
        )}
      </AnimatePresence>

      {/* Month nav + filters */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 w-32 text-center">
              {format(viewDate, 'MMMM yyyy')}
            </span>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {(['all', 'income', 'expense'] as const).map(f => (
              <button key={f} onClick={() => handleTypeFilter(f)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all',
                  filterType === f
                    ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                )}>
                {f}
              </button>
            ))}
          </div>
        </div>
        {/* Category filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Category:</span>
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setFilterCategory('all')}
              className={cn('px-2.5 py-1 rounded-lg text-xs font-semibold transition-all',
                filterCategory === 'all'
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}>
              All
            </button>
            {categoryOptions.map(cat => (
              <button key={cat.value}
                onClick={() => setFilterCategory(cat.value)}
                className={cn('px-2.5 py-1 rounded-lg text-xs font-semibold transition-all',
                  filterCategory === cat.value
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}>
                {cat.emoji} {cat.value}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transaction list */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 px-5 py-2">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-300 dark:text-slate-600 py-8 text-center">
            No transactions for {format(viewDate, 'MMMM')} — click <strong>Add</strong> to get started.
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {filtered.map(tx => (
              <TxRow key={tx.id} tx={tx} incomeCats={incomeCategories} expenseCats={expenseCategories} onDelete={deleteTransaction} onEdit={editTransaction} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
