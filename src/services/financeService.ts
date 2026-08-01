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

export interface RecurringTransaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  note: string
  appliedMonths: string[]  // ['2026-06', '2026-07', ...]
}

// Separate per-event expense tracking that doesn't affect main totals
export interface BucketItem {
  id: string
  amount: number
  note: string
  date: string
  addedToTracker: boolean
}

export interface BudgetBucket {
  id: string
  name: string
  emoji: string
  color: string
  items: BucketItem[]
  createdAt: string
}

export interface FinanceData {
  transactions: Transaction[]
  goals: FinanceGoal[]
  recurring: RecurringTransaction[]
  buckets: BudgetBucket[]
  incomeCategories: FinanceCategory[]
  expenseCategories: FinanceCategory[]
  startingBalance: number
  startingBalanceDate: string | null
  monthlyIncome: number
  budgets: Record<string, number>  // category → monthly limit
}

// ── Categories ────────────────────────────────────────────────────────────────

export interface FinanceCategory {
  value: string
  emoji: string
}

export const DEFAULT_INCOME_CATEGORIES: FinanceCategory[] = [
  { value: 'Work',        emoji: '💼' },
  { value: 'Gift',        emoji: '🎁' },
  { value: 'Selling',     emoji: '💰' },
  { value: 'Tasteocracy', emoji: '🍽️' },
]

export const DEFAULT_EXPENSE_CATEGORIES: FinanceCategory[] = [
  { value: 'Food',          emoji: '🍔' },
  { value: 'Subscriptions', emoji: '🔔' },
  { value: 'Car',           emoji: '🚗' },
  { value: 'Clothes/Care',  emoji: '👕' },
  { value: 'Work/Realtor',  emoji: '🏢' },
  { value: 'Spain',         emoji: '🇪🇸' },
  { value: 'ETC',           emoji: '📦' },
]

// Aliases kept for places not yet updated
export const INCOME_CATEGORIES = DEFAULT_INCOME_CATEGORIES
export const EXPENSE_CATEGORIES = DEFAULT_EXPENSE_CATEGORIES

export const GOAL_COLORS = [
  '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
]

export function categoryEmoji(
  type: TransactionType,
  category: string,
  incomeCats: FinanceCategory[] = DEFAULT_INCOME_CATEGORIES,
  expenseCats: FinanceCategory[] = DEFAULT_EXPENSE_CATEGORIES,
): string {
  const list = type === 'income' ? incomeCats : expenseCats
  return list.find(c => c.value === category)?.emoji ?? (type === 'income' ? '💸' : '💳')
}

// ── Budget generation (50/30/20 adapted) ─────────────────────────────────────

export function generateBudgets(monthlyIncome: number): Record<string, number> {
  return {
    'Food':          Math.round(monthlyIncome * 0.15),
    'Subscriptions': Math.round(monthlyIncome * 0.05),
    'Car':           Math.round(monthlyIncome * 0.12),
    'Clothes/Care':  Math.round(monthlyIncome * 0.07),
    'ETC':           Math.round(monthlyIncome * 0.08),
  }
}

// ── Storage ───────────────────────────────────────────────────────────────────

function storageKey(userId: string): string {
  return `finance_${userId}`
}

const EMPTY: FinanceData = {
  transactions: [], goals: [], recurring: [], buckets: [],
  incomeCategories: DEFAULT_INCOME_CATEGORIES,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  startingBalance: 0, startingBalanceDate: null,
  monthlyIncome: 0, budgets: {},
}

export function loadFinanceData(userId: string): FinanceData {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    const p = raw ? JSON.parse(raw) : {}
    return {
      transactions:        p.transactions        ?? [],
      goals:               p.goals               ?? [],
      recurring:           p.recurring           ?? [],
      buckets:             p.buckets             ?? [],
      incomeCategories:    p.incomeCategories    ?? DEFAULT_INCOME_CATEGORIES,
      expenseCategories:   p.expenseCategories   ?? DEFAULT_EXPENSE_CATEGORIES,
      startingBalance:     p.startingBalance     ?? 0,
      startingBalanceDate: p.startingBalanceDate ?? null,
      monthlyIncome:       p.monthlyIncome       ?? 0,
      budgets:             p.budgets             ?? {},
    }
  } catch {
    return { ...EMPTY }
  }
}

export function saveFinanceData(userId: string, data: FinanceData): void {
  localStorage.setItem(storageKey(userId), JSON.stringify(data))
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// ── Transactions ──────────────────────────────────────────────────────────────

export function addTransaction(data: FinanceData, tx: Omit<Transaction, 'id'>): FinanceData {
  return { ...data, transactions: [{ ...tx, id: uid() }, ...data.transactions] }
}

export function addTransactions(data: FinanceData, txs: Omit<Transaction, 'id'>[]): FinanceData {
  const newTxs = txs.map(tx => ({ ...tx, id: uid() }))
  return { ...data, transactions: [...newTxs, ...data.transactions] }
}

export function deleteTransaction(data: FinanceData, id: string): FinanceData {
  return { ...data, transactions: data.transactions.filter(t => t.id !== id) }
}

export function editTransaction(data: FinanceData, id: string, patch: Partial<Omit<Transaction, 'id'>>): FinanceData {
  return { ...data, transactions: data.transactions.map(t => t.id === id ? { ...t, ...patch } : t) }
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

// ── Recurring transactions ────────────────────────────────────────────────────

export function addRecurring(data: FinanceData, r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>): FinanceData {
  return { ...data, recurring: [...data.recurring, { ...r, id: uid(), appliedMonths: [] }] }
}

// Adds a recurring record (marking this month applied) AND the first transaction in one operation.
// Avoids the stale-closure bug of calling addRecurring + addTransaction separately.
export function addRecurringAndApply(
  data: FinanceData,
  r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>,
  tx: Omit<Transaction, 'id'>,
): FinanceData {
  const currentMonth = monthKey(tx.date)
  const withRecurring = { ...data, recurring: [...data.recurring, { ...r, id: uid(), appliedMonths: [currentMonth] }] }
  return addTransaction(withRecurring, tx)
}

export function deleteRecurring(data: FinanceData, id: string): FinanceData {
  return { ...data, recurring: data.recurring.filter(r => r.id !== id) }
}

export function editRecurring(data: FinanceData, id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'appliedMonths'>>): FinanceData {
  return { ...data, recurring: data.recurring.map(r => r.id === id ? { ...r, ...patch } : r) }
}

// Auto-apply all recurring transactions that haven't been applied for today's month.
// Returns the updated data (caller should persist if changed === true).
export function applyRecurring(data: FinanceData, today: string): { data: FinanceData; changed: boolean } {
  const currentMonth = monthKey(today)
  const firstOfMonth = currentMonth + '-01'
  let next = data
  let changed = false

  for (const r of data.recurring) {
    if (!r.appliedMonths.includes(currentMonth)) {
      next = addTransaction(next, {
        type: r.type, amount: r.amount, category: r.category,
        date: firstOfMonth, note: r.note || '',
      })
      next = {
        ...next,
        recurring: next.recurring.map(rec =>
          rec.id === r.id
            ? { ...rec, appliedMonths: [...rec.appliedMonths, currentMonth] }
            : rec
        ),
      }
      changed = true
    }
  }

  return { data: next, changed }
}

// ── Buckets (trip/event expense tracking, separate from main totals) ──────────

export function addBucket(data: FinanceData, bucket: Omit<BudgetBucket, 'id' | 'items' | 'createdAt'>): FinanceData {
  const newBucket: BudgetBucket = { ...bucket, id: uid(), items: [], createdAt: new Date().toISOString().slice(0, 10) }
  return { ...data, buckets: [...(data.buckets ?? []), newBucket] }
}

export function deleteBucket(data: FinanceData, id: string): FinanceData {
  return { ...data, buckets: (data.buckets ?? []).filter(b => b.id !== id) }
}

export function updateBucket(data: FinanceData, id: string, patch: Partial<Pick<BudgetBucket, 'name' | 'emoji' | 'color'>>): FinanceData {
  return { ...data, buckets: (data.buckets ?? []).map(b => b.id === id ? { ...b, ...patch } : b) }
}

export function addBucketItem(data: FinanceData, bucketId: string, item: Omit<BucketItem, 'id' | 'addedToTracker'>): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId
        ? { ...b, items: [...b.items, { ...item, id: uid(), addedToTracker: false }] }
        : b
    ),
  }
}

export function deleteBucketItem(data: FinanceData, bucketId: string, itemId: string): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId ? { ...b, items: b.items.filter(i => i.id !== itemId) } : b
    ),
  }
}

export function markBucketItemAdded(data: FinanceData, bucketId: string, itemId: string): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId
        ? { ...b, items: b.items.map(i => i.id === itemId ? { ...i, addedToTracker: true } : i) }
        : b
    ),
  }
}

// ── User-defined categories ───────────────────────────────────────────────────

export function addFinanceCategory(data: FinanceData, type: TransactionType, cat: FinanceCategory): FinanceData {
  const key = type === 'income' ? 'incomeCategories' : 'expenseCategories'
  if (data[key].some(c => c.value.toLowerCase() === cat.value.toLowerCase())) return data
  return { ...data, [key]: [...data[key], cat] }
}

export function removeFinanceCategory(data: FinanceData, type: TransactionType, value: string): FinanceData {
  const key = type === 'income' ? 'incomeCategories' : 'expenseCategories'
  return { ...data, [key]: data[key].filter(c => c.value !== value) }
}

// ── Setup ─────────────────────────────────────────────────────────────────────

export function setStartingBalance(data: FinanceData, amount: number, date: string): FinanceData {
  return { ...data, startingBalance: amount, startingBalanceDate: date }
}

export function setMonthlyIncome(data: FinanceData, income: number): FinanceData {
  return { ...data, monthlyIncome: income, budgets: generateBudgets(income) }
}

// ── Aggregation ───────────────────────────────────────────────────────────────

export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function currentBalance(data: FinanceData): number {
  const income  = data.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = data.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return data.startingBalance + income - expense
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
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }))
}

export function incomeByCategory(transactions: Transaction[], month: string) {
  const income = transactions.filter(t => t.type === 'income' && monthKey(t.date) === month)
  const map: Record<string, number> = {}
  income.forEach(t => { map[t.category] = (map[t.category] ?? 0) + t.amount })
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }))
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
    const net = income - expense
    // Use local date constructor (not ISO string) to avoid UTC timezone shift
    const [y, mo] = m.split('-').map(Number)
    const label = new Date(y, mo - 1, 1).toLocaleString('default', { month: 'short' })
    return { month: label, income, expense, net }
  })
}

export function fmt(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}

export function fmtDecimal(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
}
