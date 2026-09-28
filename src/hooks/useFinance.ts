import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  loadFinanceData, saveFinanceData,
  addTransaction, addTransactions, deleteTransaction, editTransaction,
  addGoal, updateGoal, deleteGoal,
  addRecurring, addRecurringAndApply, deleteRecurring, editRecurring, applyRecurring,
  addBucket, deleteBucket, updateBucket, addBucketItem, deleteBucketItem, markBucketItemAdded,
  setBucketItemCategory,
  addFinanceCategory, removeFinanceCategory,
  setStartingBalance, setMonthlyIncome,
  DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES,
  type FinanceData, type Transaction, type FinanceGoal, type RecurringTransaction,
  type BudgetBucket, type BucketItem, type BucketCategory, type FinanceCategory, type TransactionType,
} from '@/services/financeService'
import { kvGet, kvSet } from '@/lib/userKV'

const EMPTY: FinanceData = {
  transactions: [], goals: [], recurring: [], buckets: [],
  incomeCategories: DEFAULT_INCOME_CATEGORIES,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  startingBalance: 0, startingBalanceDate: null,
  monthlyIncome: 0, budgets: {},
}

export function useFinance() {
  const { user } = useAuth()

  // Start with localStorage for an instant first render, Supabase load follows in useEffect
  const [data, setData] = useState<FinanceData>(() =>
    user ? loadFinanceData(user.id) : { ...EMPTY }
  )

  useEffect(() => {
    if (!user) return
    async function load() {
      const today = format(new Date(), 'yyyy-MM-dd')

      // Try Supabase first
      let finData = await kvGet<FinanceData | null>(user!.id, 'finance', null)

      // Normalize fields added after initial release (backwards compat)
      // Also merge any new default categories the user's saved list may be missing
      if (finData) {
        const mergeCats = (saved: typeof DEFAULT_INCOME_CATEGORIES, defaults: typeof DEFAULT_INCOME_CATEGORIES) => {
          const savedVals = new Set(saved.map(c => c.value))
          const missing = defaults.filter(c => !savedVals.has(c.value))
          return missing.length > 0 ? [...saved, ...missing] : saved
        }
        const savedIncome  = finData.incomeCategories  ?? DEFAULT_INCOME_CATEGORIES
        const savedExpense = finData.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES
        finData = {
          ...finData,
          buckets:           finData.buckets ?? [],
          incomeCategories:  mergeCats(savedIncome,  DEFAULT_INCOME_CATEGORIES),
          expenseCategories: mergeCats(savedExpense, DEFAULT_EXPENSE_CATEGORIES),
        }
      }

      if (!finData) {
        // Migrate from localStorage if anything is there
        const legacy = loadFinanceData(user!.id)
        finData = legacy
        if (legacy.transactions.length > 0 || legacy.startingBalance > 0) {
          await kvSet(user!.id, 'finance', legacy)
        }
      }

      // Apply recurring on load
      const { data: applied, changed } = applyRecurring(finData, today)
      const final = changed ? applied : finData
      if (changed) await kvSet(user!.id, 'finance', final)
      saveFinanceData(user!.id, final) // keep localStorage in sync as cache
      setData(final)
    }
    load()
  }, [user])

  const persist = useCallback((next: FinanceData) => {
    setData(next)
    if (user) {
      saveFinanceData(user.id, next) // localStorage cache
      kvSet(user.id, 'finance', next) // Supabase sync
    }
  }, [user])

  return {
    data,
    transactions: data.transactions,
    goals: data.goals,
    recurring: data.recurring,
    buckets: data.buckets ?? [],
    incomeCategories: data.incomeCategories ?? DEFAULT_INCOME_CATEGORIES,
    expenseCategories: data.expenseCategories ?? DEFAULT_EXPENSE_CATEGORIES,
    startingBalance: data.startingBalance,
    startingBalanceDate: data.startingBalanceDate,
    monthlyIncome: data.monthlyIncome,
    budgets: data.budgets,

    addTransaction: (tx: Omit<Transaction, 'id'>) => persist(addTransaction(data, tx)),
    addTransactions: (txs: Omit<Transaction, 'id'>[]) => persist(addTransactions(data, txs)),
    deleteTransaction: (id: string) => persist(deleteTransaction(data, id)),
    editTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) =>
      persist(editTransaction(data, id, patch)),

    addGoal: (goal: Omit<FinanceGoal, 'id'>) => persist(addGoal(data, goal)),
    updateGoal: (id: string, patch: Partial<Omit<FinanceGoal, 'id'>>) =>
      persist(updateGoal(data, id, patch)),
    deleteGoal: (id: string) => persist(deleteGoal(data, id)),

    addRecurring: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>) =>
      persist(addRecurring(data, r)),
    addRecurringAndTransaction: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>, tx: Omit<Transaction, 'id'>) =>
      persist(addRecurringAndApply(data, r, tx)),
    deleteRecurring: (id: string) => persist(deleteRecurring(data, id)),
    editRecurring: (id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'appliedMonths'>>) =>
      persist(editRecurring(data, id, patch)),

    addBucket: (b: Omit<BudgetBucket, 'id' | 'items' | 'createdAt'>) => persist(addBucket(data, b)),
    deleteBucket: (id: string) => persist(deleteBucket(data, id)),
    updateBucket: (id: string, patch: Partial<Pick<BudgetBucket, 'name' | 'emoji' | 'color'>>) =>
      persist(updateBucket(data, id, patch)),
    addBucketItem: (bucketId: string, item: Omit<BucketItem, 'id' | 'addedToTracker'>) =>
      persist(addBucketItem(data, bucketId, item)),
    deleteBucketItem: (bucketId: string, itemId: string) =>
      persist(deleteBucketItem(data, bucketId, itemId)),
    setBucketItemCategory: (bucketId: string, itemId: string, category: BucketCategory) =>
      persist(setBucketItemCategory(data, bucketId, itemId, category)),
    markBucketItemAdded: (bucketId: string, itemId: string, tx: Omit<Transaction, 'id'>) => {
      const withTx = addTransaction(data, tx)
      persist(markBucketItemAdded(withTx, bucketId, itemId))
    },

    addCategory: (type: TransactionType, cat: FinanceCategory) =>
      persist(addFinanceCategory(data, type, cat)),
    removeCategory: (type: TransactionType, value: string) =>
      persist(removeFinanceCategory(data, type, value)),

    setupBalance: (amount: number, date: string) =>
      persist(setStartingBalance(data, amount, date)),
    setupIncome: (income: number) =>
      persist(setMonthlyIncome(data, income)),
  }
}
