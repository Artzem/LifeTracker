import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Flame } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { HabitCard } from '@/components/habits/HabitCard'
import { HabitForm } from '@/components/habits/HabitForm'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { CircularProgress } from '@/components/ui/Progress'
import { PageLoader, EmptyState } from '@/components/ui/Spinner'
import { useHabits } from '@/hooks/useHabits'
import { useAuth } from '@/context/AuthContext'
import type { Habit } from '@/types'

export const Habits: React.FC = () => {
  const { user } = useAuth()
  const { habits, loading, createHabit, updateHabit, deleteHabit, toggleToday, isCompletedToday, consistencyScore } = useHabits()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  const openCreate = () => { setEditingHabit(null); setModalOpen(true) }
  const openEdit = (habit: Habit) => { setEditingHabit(habit); setModalOpen(true) }
  const closeModal = () => { setModalOpen(false); setEditingHabit(null) }

  const handleSubmit = async (data: Partial<Habit>) => {
    if (!user) return
    if (editingHabit) {
      await updateHabit(editingHabit.id, data)
    } else {
      await createHabit({ ...data as Omit<Habit, 'id' | 'created_at' | 'updated_at' | 'streak' | 'longest_streak' | 'logs'>, user_id: user.id })
    }
    closeModal()
  }

  const completedCount = habits.filter(h => isCompletedToday(h.id)).length
  const topStreak = Math.max(...habits.map(h => h.streak ?? 0), 0)

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header
        title="Habits"
        description={`${completedCount}/${habits.length} done today`}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Habit
          </Button>
        }
      />

      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Stats row */}
        {habits.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <Card padding="sm" className="flex items-center gap-3">
              <CircularProgress value={consistencyScore} size={48} color="#8b5cf6">
                <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                  {consistencyScore}%
                </span>
              </CircularProgress>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Today</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Consistency</p>
              </div>
            </Card>

            <Card padding="sm" className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center flex-shrink-0">
                <Flame className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Best streak</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{topStreak} days</p>
              </div>
            </Card>

            <Card padding="sm" className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center flex-shrink-0 text-lg">
                🎯
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Active</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{habits.length} habits</p>
              </div>
            </Card>
          </motion.div>
        )}

        {habits.length === 0 ? (
          <EmptyState
            icon={<Flame className="h-7 w-7" />}
            title="No habits yet"
            description="Track daily habits to build streaks and improve consistency over time"
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Create your first habit
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {habits.map(habit => (
              <HabitCard
                key={habit.id}
                habit={habit}
                isCompletedToday={isCompletedToday(habit.id)}
                onToggle={toggleToday}
                onEdit={openEdit}
                onDelete={deleteHabit}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingHabit ? 'Edit Habit' : 'New Habit'}
      >
        <HabitForm
          habit={editingHabit}
          onSubmit={handleSubmit}
          onCancel={closeModal}
        />
      </Modal>
    </div>
  )
}
