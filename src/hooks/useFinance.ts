import { useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  loadFinanceData, saveFinanceData,
  addTransaction, deleteTransaction, editTransaction,
  addGoal, updateGoal, deleteGoal,
  type FinanceData, type Transaction, type FinanceGoal,
} from '@/services/financeService'

export function useFinance() {
  const { user } = useAuth()

  const [data, setData] = useState<FinanceData>(() =>
    user ? loadFinanceData(user.id) : { transactions: [], goals: [] }
  )

  const persist = useCallback((next: FinanceData) => {
    if (user) saveFinanceData(user.id, next)
    setData(next)
  }, [user])

  return {
    transactions: data.transactions,
    goals: data.goals,

    addTransaction: (tx: Omit<Transaction, 'id'>) => persist(addTransaction(data, tx)),
    deleteTransaction: (id: string) => persist(deleteTransaction(data, id)),
    editTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) =>
      persist(editTransaction(data, id, patch)),

    addGoal: (goal: Omit<FinanceGoal, 'id'>) => persist(addGoal(data, goal)),
    updateGoal: (id: string, patch: Partial<Omit<FinanceGoal, 'id'>>) =>
      persist(updateGoal(data, id, patch)),
    deleteGoal: (id: string) => persist(deleteGoal(data, id)),
  }
}
