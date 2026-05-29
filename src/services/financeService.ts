// ── Types ─────────────────────────────────────────────────────────────────────

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  date: string   // yyyy-MM-dd
  note: string
}

export interface FinanceGoal {
  id: string
  title: string
  emoji: string
  targetAmount: number
  currentAmount: number
  targetDate: string | null
  color: string
}

export interface FinanceData {
  transactions: Transaction[]
  goals: FinanceGoal[]
}

// ── Categories ────────────────────────────────────────────────────────────────

export const INCOME_CATEGORIES = [
  { value: 'Salary',      emoji: '💼' },
  { value: 'Freelance',   emoji: '💻' },
  { value: 'Investment',  emoji: '📈' },
  { value: 'Gift',        emoji: '🎁' },
  { value: 'Other',       emoji: '💸' },
]

export const EXPENSE_CATEGORIES = [
  { value: 'Food & Dining',  emoji: '🍔' },
  { value: 'Transport',      emoji: '🚗' },
  { value: 'Housing',        emoji: '🏠' },
  { value: 'Entertainment',  emoji: '🎬' },
  { value: 'Shopping',       emoji: '🛍️' },
  { value: 'Health',         emoji: '🏥' },
  { value: 'Education',      emoji: '📚' },
  { value: 'Utilities',      emoji: '⚡' },
  { value: 'Other',          emoji: '💳' },
]

export const GOAL_COLORS = [
  '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
]

export function categoryEmoji(type: TransactionType, category: string): string {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  return list.find(c => c.value === category)?.emoji ?? (type === 'income' ? '💸' : '💳')
}

// ── Storage ───────────────────────────────────────────────────────────────────

function storageKey(userId: string): string {
  return `finance_${userId}`
}

export function loadFinanceData(userId: string): FinanceData {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? JSON.parse(raw) : { transactions: [], goals: [] }
  } catch {
    return { transactions: [], goals: [] }
  }
}

export function saveFinanceData(userId: string, data: FinanceData): void {
  localStorage.setItem(storageKey(userId), JSON.stringify(data))
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// ── Transactions ──────────────────────────────────────────────────────────────

export function addTransaction(
  data: FinanceData,
  tx: Omit<Transaction, 'id'>,
): FinanceData {
  return { ...data, transactions: [{ ...tx, id: uid() }, ...data.transactions] }
}

export function deleteTransaction(data: FinanceData, id: string): FinanceData {
  return { ...data, transactions: data.transactions.filter(t => t.id !== id) }
}

export function editTransaction(data: FinanceData, id: string, patch: Partial<Omit<Transaction, 'id'>>): FinanceData {
  return {
    ...data,
    transactions: data.transactions.map(t => t.id === id ? { ...t, ...patch } : t),
  }
}

// ── Goals ─────────────────────────────────────────────────────────────────────

export function addGoal(data: FinanceData, goal: Omit<FinanceGoal, 'id'>): FinanceData {
  return { ...data, goals: [...data.goals, { ...goal, id: uid() }] }
}

export function updateGoal(data: FinanceData, id: string, patch: Partial<Omit<FinanceGoal, 'id'>>): FinanceData {
  return { ...data, goals: data.goals.map(g => g.id === id ? { ...g, ...patch } : g) }
}

export function deleteGoal(data: FinanceData, id: string): FinanceData {
  return { ...data, goals: data.goals.filter(g => g.id !== id) }
}

// ── Aggregation helpers ───────────────────────────────────────────────────────

export function monthKey(date: string): string {
  return date.slice(0, 7) // "yyyy-MM"
}

export function monthlyTotals(transactions: Transaction[], month: string) {
  const relevant = transactions.filter(t => monthKey(t.date) === month)
  const income  = relevant.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = relevant.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, net: income - expense, transactions: relevant }
}

export function allTimeTotals(transactions: Transaction[]) {
  const income  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, balance: income - expense }
}

export function spendingByCategory(transactions: Transaction[], month: string) {
  const expenses = transactions.filter(t => t.type === 'expense' && monthKey(t.date) === month)
  const map: Record<string, number> = {}
  expenses.forEach(t => { map[t.category] = (map[t.category] ?? 0) + t.amount })
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => ({ category, amount }))
}

export function last6MonthsData(transactions: Transaction[]) {
  const months: string[] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return months.map(m => {
    const { income, expense } = monthlyTotals(transactions, m)
    const label = new Date(m + '-01').toLocaleString('default', { month: 'short' })
    return { month: label, income, expense }
  })
}

export function fmt(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}
