import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useAuth } from '@/context/AuthContext'
import {
  loadFinanceData, saveFinanceData,
  addTransaction, deleteTransaction, editTransaction,
  addGoal, updateGoal, deleteGoal,
  addRecurring, deleteRecurring, editRecurring, applyRecurring,
  setStartingBalance, setMonthlyIncome,
  type FinanceData, type Transaction, type FinanceGoal, type RecurringTransaction,
} from '@/services/financeService'

const EMPTY: FinanceData = {
  transactions: [], goals: [], recurring: [],
  startingBalance: 0, startingBalanceDate: null,
  monthlyIncome: 0, budgets: {},
}

export function useFinance() {
  const { user } = useAuth()

  const [data, setData] = useState<FinanceData>(() =>
    user ? loadFinanceData(user.id) : { ...EMPTY }
  )

  const persist = useCallback((next: FinanceData) => {
    if (user) saveFinanceData(user.id, next)
    setData(next)
  }, [user])

  // Auto-apply recurring transactions on mount
  useEffect(() => {
    if (!user) return
    const loaded = loadFinanceData(user.id)
    const today = format(new Date(), 'yyyy-MM-dd')
    const { data: applied, changed } = applyRecurring(loaded, today)
    if (changed) {
      saveFinanceData(user.id, applied)
      setData(applied)
    } else {
      setData(loaded)
    }
  }, [user])

  return {
    data,
    transactions: data.transactions,
    goals: data.goals,
    recurring: data.recurring,
    startingBalance: data.startingBalance,
    startingBalanceDate: data.startingBalanceDate,
    monthlyIncome: data.monthlyIncome,
    budgets: data.budgets,

    addTransaction: (tx: Omit<Transaction, 'id'>) => persist(addTransaction(data, tx)),
    deleteTransaction: (id: string) => persist(deleteTransaction(data, id)),
    editTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) =>
      persist(editTransaction(data, id, patch)),

    addGoal: (goal: Omit<FinanceGoal, 'id'>) => persist(addGoal(data, goal)),
    updateGoal: (id: string, patch: Partial<Omit<FinanceGoal, 'id'>>) =>
      persist(updateGoal(data, id, patch)),
    deleteGoal: (id: string) => persist(deleteGoal(data, id)),

    addRecurring: (r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>) =>
      persist(addRecurring(data, r)),
    deleteRecurring: (id: string) => persist(deleteRecurring(data, id)),
    editRecurring: (id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'appliedMonths'>>) =>
      persist(editRecurring(data, id, patch)),

    setupBalance: (amount: number, date: string) =>
      persist(setStartingBalance(data, amount, date)),
    setupIncome: (income: number) =>
      persist(setMonthlyIncome(data, income)),
  }
}
