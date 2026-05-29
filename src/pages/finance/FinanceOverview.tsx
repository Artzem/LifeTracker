import React, { useState } from 'react'
import { format } from 'date-fns'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useFinance } from '@/hooks/useFinance'
import {
  allTimeTotals, monthlyTotals, spendingByCategory,
  last6MonthsData, categoryEmoji, fmt,
  type Transaction,
} from '@/services/financeService'
import { TrendingUp, TrendingDown, Wallet, ArrowRight } from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { NavLink } from 'react-router-dom'

// ── Stat card ─────────────────────────────────────────────────────────────────

const StatCard: React.FC<{
  label: string
  value: string
  sub?: string
  color: string
  icon: React.ReactNode
}> = ({ label, value, sub, color, icon }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</span>
      <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', color)}>
        {icon}
      </div>
    </div>
    <div>
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  </div>
)

// ── Recent transaction row ────────────────────────────────────────────────────

const TxRow: React.FC<{ tx: Transaction }> = ({ tx }) => (
  <div className="flex items-center gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-base flex-shrink-0">
      {categoryEmoji(tx.type, tx.category)}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
        {tx.note || tx.category}
      </p>
      <p className="text-[11px] text-slate-400">{tx.category} · {format(new Date(tx.date + 'T12:00:00'), 'MMM d')}</p>
    </div>
    <span className={cn('text-sm font-semibold tabular-nums', tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
      {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
    </span>
  </div>
)

// ── Custom tooltip ────────────────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export const FinanceOverview: React.FC = () => {
  const { transactions } = useFinance()
  const today = format(new Date(), 'yyyy-MM')
  const [viewMonth] = useState(today)

  const allTime = allTimeTotals(transactions)
  const monthly = monthlyTotals(transactions, viewMonth)
  const categoryBreakdown = spendingByCategory(transactions, viewMonth)
  const chartData = last6MonthsData(transactions)
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

  const monthLabel = format(new Date(viewMonth + '-01'), 'MMMM yyyy')

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Finance</h1>
        <p className="text-sm text-slate-400 mt-0.5">{monthLabel} overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Balance"
          value={fmt(allTime.balance)}
          sub="All time"
          color={allTime.balance >= 0 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-500'}
          icon={<Wallet size={16} />}
        />
        <StatCard
          label="Income"
          value={fmt(monthly.income)}
          sub={monthLabel}
          color="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600"
          icon={<TrendingUp size={16} />}
        />
        <StatCard
          label="Expenses"
          value={fmt(monthly.expense)}
          sub={monthLabel}
          color="bg-rose-100 dark:bg-rose-900/30 text-rose-500"
          icon={<TrendingDown size={16} />}
        />
      </div>

      {/* Net savings banner */}
      {(monthly.income > 0 || monthly.expense > 0) && (
        <div className={cn(
          'rounded-2xl px-5 py-4 flex items-center justify-between',
          monthly.net >= 0
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50'
            : 'bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/50'
        )}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-0.5">
              {monthLabel} Net
            </p>
            <p className={cn('text-xl font-bold', monthly.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400')}>
              {monthly.net >= 0 ? '+' : ''}{fmt(monthly.net)}
            </p>
          </div>
          {monthly.income > 0 && (
            <div className="text-right">
              <p className="text-xs text-slate-400">Savings rate</p>
              <p className="text-lg font-bold text-slate-700 dark:text-slate-300">
                {Math.round((monthly.net / monthly.income) * 100)}%
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-5 gap-6">
        {/* 6-month chart */}
        <div className="col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Last 6 Months</h2>
          {transactions.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-slate-300 dark:text-slate-600 text-sm">
              No transactions yet
            </div>
          ) : (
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
          )}
        </div>

        {/* Category breakdown */}
        <div className="col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Spending by Category</h2>
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 text-center mt-8">No expenses this month</p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.slice(0, 5).map(({ category, amount }) => {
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
          )}
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Recent Transactions</h2>
          <NavLink to="/finance/transactions"
            className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 font-medium">
            See all <ArrowRight size={12} />
          </NavLink>
        </div>
        {recent.length === 0
          ? <p className="text-sm text-slate-300 dark:text-slate-600 py-4">No transactions yet — add your first one.</p>
          : recent.map(tx => <TxRow key={tx.id} tx={tx} />)
        }
      </div>
    </div>
  )
}
