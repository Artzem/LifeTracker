import React, { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useFinance } from '@/hooks/useFinance'
import {
  currentBalance, monthlyTotals, spendingByCategory,
  last6MonthsData, categoryEmoji, fmt, fmtDecimal,
  INCOME_CATEGORIES, EXPENSE_CATEGORIES,
  type Transaction, type TransactionType,
} from '@/services/financeService'
import { TrendingUp, TrendingDown, Plus, X, ArrowRight } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { NavLink } from 'react-router-dom'

// ── Quick-add form ────────────────────────────────────────────────────────────

const QuickAdd: React.FC<{
  defaultType: TransactionType
  onAdd: (tx: Omit<Transaction, 'id'>) => void
  onClose: () => void
}> = ({ defaultType, onAdd, onClose }) => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [type, setType]         = useState<TransactionType>(defaultType)
  const [amount, setAmount]     = useState('')
  const [category, setCategory] = useState(
    defaultType === 'income' ? INCOME_CATEGORIES[0].value : EXPENSE_CATEGORIES[0].value
  )
  const [note, setNote]   = useState('')
  const [date, setDate]   = useState(today)

  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const switchType = (t: TransactionType) => {
    setType(t)
    setCategory(t === 'income' ? INCOME_CATEGORIES[0].value : EXPENSE_CATEGORIES[0].value)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(amount)
    if (!num || num <= 0) return
    onAdd({ type, amount: num, category, date, note: note.trim() })
    setAmount(''); setNote('')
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
      <div className="flex gap-2">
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
      <div className="flex gap-2">
        <input type="text" placeholder="Note (optional)"
          value={note} onChange={e => setNote(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm outline-none border border-slate-200 dark:border-slate-700 focus:border-violet-400 placeholder:text-slate-300" />
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm outline-none border border-slate-200 dark:border-slate-700" />
      </div>

      <div className="flex gap-2">
        <button type="submit"
          className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors">
          Add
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
  const [income, setIncome]   = useState('')
  const today = format(new Date(), 'yyyy-MM-dd')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const b = parseFloat(balance)
    const i = parseFloat(income)
    if (!b) return
    onSetup(b, i || 0, today)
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
        <h2 className="text-lg font-bold">Set your starting point</h2>
        <p className="text-sm text-violet-200 mt-1">Enter your current balance and monthly income to unlock budget goals.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-violet-200 mb-1 block">
            Current bank balance
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-300 font-semibold">$</span>
            <input autoFocus type="number" step="0.01" min="0" placeholder="8297.21"
              value={balance} onChange={e => setBalance(e.target.value)}
              className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-white/10 text-white placeholder:text-violet-300 text-sm outline-none border border-white/20 focus:border-white/50" />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-violet-200 mb-1 block">
            Monthly income (optional)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-300 font-semibold">$</span>
            <input type="number" step="0.01" min="0" placeholder="for budget goals"
              value={income} onChange={e => setIncome(e.target.value)}
              className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-white/10 text-white placeholder:text-violet-300 text-sm outline-none border border-white/20 focus:border-white/50" />
          </div>
        </div>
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

// ── Main ──────────────────────────────────────────────────────────────────────

export const FinanceOverview: React.FC = () => {
  const {
    transactions, startingBalance, startingBalanceDate,
    monthlyIncome, budgets, addTransaction, setupBalance, setupIncome,
  } = useFinance()

  const [quickAdd, setQuickAdd] = useState<TransactionType | null>(null)

  const today      = format(new Date(), 'yyyy-MM')
  const todayFull  = format(new Date(), 'yyyy-MM-dd')
  const monthLabel = format(new Date(), 'MMMM yyyy')

  const isSetup    = startingBalance > 0 || transactions.length > 0
  const balance    = useMemo(() => {
    const inc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const exp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    return startingBalance + inc - exp
  }, [transactions, startingBalance])

  const monthly    = useMemo(() => monthlyTotals(transactions, today), [transactions, today])
  const categories = useMemo(() => spendingByCategory(transactions, today), [transactions, today])
  const chartData  = useMemo(() => last6MonthsData(transactions), [transactions])
  const recent     = useMemo(() => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5), [transactions])

  const handleQuickAdd = (tx: Omit<Transaction, 'id'>) => {
    addTransaction(tx)
    setQuickAdd(null)
  }

  const handleSetup = (bal: number, inc: number, date: string) => {
    setupBalance(bal, date)
    if (inc > 0) setupIncome(inc)
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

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
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Current Balance</p>
            <p className="text-4xl font-black text-white tracking-tight">{fmtDecimal(balance)}</p>
            {startingBalanceDate && (
              <p className="text-xs text-slate-400 mt-1">
                Started {fmt(startingBalance)} on {format(new Date(startingBalanceDate + 'T12:00:00'), 'MMM d, yyyy')}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 mb-0.5">{monthLabel}</p>
            <p className="text-sm font-semibold text-emerald-400">+{fmt(monthly.income)}</p>
            <p className="text-sm font-semibold text-rose-400">−{fmt(monthly.expense)}</p>
          </div>
        </div>

        {/* Quick-add buttons */}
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
      </div>

      {/* Quick-add form */}
      <AnimatePresence>
        {quickAdd && (
          <QuickAdd
            key={quickAdd}
            defaultType={quickAdd}
            onAdd={handleQuickAdd}
            onClose={() => setQuickAdd(null)}
          />
        )}
      </AnimatePresence>

      {/* ── Budget goals ── */}
      {Object.keys(budgets).length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">Budget Goals</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Based on {fmt(monthlyIncome)}/mo income · 50/30/20 rule</p>
            </div>
            <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 dark:bg-violet-950/30 px-2 py-1 rounded-full">{monthLabel}</span>
          </div>
          <div className="space-y-3">
            {EXPENSE_CATEGORIES.map(cat => {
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
          {monthlyIncome === 0 && (
            <button
              onClick={() => {
                const inc = parseFloat(prompt('Enter your monthly income:') ?? '0')
                if (inc > 0) setupIncome(inc)
              }}
              className="mt-3 text-xs text-violet-600 dark:text-violet-400 font-medium hover:underline"
            >
              + Set monthly income for budget goals
            </button>
          )}
        </div>
      )}

      {/* Show setup income prompt if balance set but no income */}
      {isSetup && monthlyIncome === 0 && Object.keys(budgets).length === 0 && (
        <div className="bg-violet-50 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/50 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">Enable Budget Goals</p>
            <p className="text-xs text-violet-500 mt-0.5">Add your monthly income to get personalized category budgets</p>
          </div>
          <button
            onClick={() => {
              const inc = parseFloat(prompt('Monthly income ($):') ?? '0')
              if (inc > 0) setupIncome(inc)
            }}
            className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-colors shrink-0"
          >
            Set Income
          </button>
        </div>
      )}

      {/* ── 6-month chart + category breakdown ── */}
      {transactions.length > 0 && (
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">Last 6 Months</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData} barSize={10} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4,4,0,0]} />
                <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
            <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">This Month Spending</h2>
            {categories.length === 0
              ? <p className="text-xs text-slate-400 text-center mt-8">No expenses yet</p>
              : <div className="space-y-3">
                  {categories.slice(0, 5).map(({ category, amount }) => {
                    const pct = monthly.expense > 0 ? (amount / monthly.expense) * 100 : 0
                    return (
                      <div key={category}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-slate-600 dark:text-slate-400">{categoryEmoji('expense', category)} {category}</span>
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{fmt(amount)}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-rose-400 dark:bg-rose-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
            }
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
                {categoryEmoji(tx.type, tx.category)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{tx.note || tx.category}</p>
                <p className="text-[11px] text-slate-400">{tx.category} · {format(new Date(tx.date + 'T12:00:00'), 'MMM d')}</p>
              </div>
              <span className={cn('text-sm font-bold tabular-nums', tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
                {tx.type === 'income' ? '+' : '−'}{fmt(tx.amount)}
              </span>
            </div>
          ))
        )}
      </div>

    </div>
  )
}
