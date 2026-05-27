import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Target } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { GoalCard } from '@/components/goals/GoalCard'
import { GoalForm } from '@/components/goals/GoalForm'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PageLoader, EmptyState } from '@/components/ui/Spinner'
import { useGoals } from '@/hooks/useGoals'
import { useAuth } from '@/context/AuthContext'
import type { Goal } from '@/types'

export const Goals: React.FC = () => {
  const { user } = useAuth()
  const {
    goals, activeGoals, completedGoals, loading,
    createGoal, updateGoal, deleteGoal,
    createMilestone, toggleMilestone, deleteMilestone,
  } = useGoals()

  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [milestoneModal, setMilestoneModal] = useState<{ open: boolean; goalId: string }>({ open: false, goalId: '' })
  const [milestoneName, setMilestoneName] = useState('')
  const [milestoneDate, setMilestoneDate] = useState('')

  const openCreate = () => { setEditingGoal(null); setGoalModalOpen(true) }
  const openEdit = (goal: Goal) => { setEditingGoal(goal); setGoalModalOpen(true) }
  const closeGoalModal = () => { setGoalModalOpen(false); setEditingGoal(null) }

  const handleGoalSubmit = async (data: Partial<Goal>) => {
    if (!user) return
    if (editingGoal) {
      await updateGoal(editingGoal.id, data)
    } else {
      await createGoal({ ...data as Omit<Goal, 'id' | 'created_at' | 'updated_at' | 'milestones'>, user_id: user.id })
    }
    closeGoalModal()
  }

  const openMilestoneModal = (goalId: string) => {
    setMilestoneName('')
    setMilestoneDate('')
    setMilestoneModal({ open: true, goalId })
  }

  const handleAddMilestone = async () => {
    if (!milestoneName.trim()) return
    await createMilestone(milestoneModal.goalId, milestoneName.trim(), milestoneDate || undefined)
    setMilestoneModal({ open: false, goalId: '' })
  }

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header
        title="Goals"
        description={`${activeGoals.length} active, ${completedGoals.length} completed`}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Goal
          </Button>
        }
      />

      <div className="p-6 max-w-3xl mx-auto space-y-6">
        {goals.length === 0 ? (
          <EmptyState
            icon={<Target className="h-7 w-7" />}
            title="No goals yet"
            description="Set long-term goals and break them into milestones to track your progress"
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Create your first goal
              </Button>
            }
          />
        ) : (
          <>
            {activeGoals.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-3">
                  Active — {activeGoals.length}
                </h2>
                <motion.div className="space-y-3">
                  {activeGoals.map(goal => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      onEdit={openEdit}
                      onDelete={deleteGoal}
                      onAddMilestone={openMilestoneModal}
                      onToggleMilestone={toggleMilestone}
                      onDeleteMilestone={deleteMilestone}
                    />
                  ))}
                </motion.div>
              </section>
            )}

            {completedGoals.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mb-3">
                  Completed — {completedGoals.length}
                </h2>
                <div className="space-y-3 opacity-70">
                  {completedGoals.map(goal => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      onEdit={openEdit}
                      onDelete={deleteGoal}
                      onAddMilestone={openMilestoneModal}
                      onToggleMilestone={toggleMilestone}
                      onDeleteMilestone={deleteMilestone}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Goal modal */}
      <Modal
        open={goalModalOpen}
        onClose={closeGoalModal}
        title={editingGoal ? 'Edit Goal' : 'New Goal'}
      >
        <GoalForm
          goal={editingGoal}
          onSubmit={handleGoalSubmit}
          onCancel={closeGoalModal}
        />
      </Modal>

      {/* Milestone modal */}
      <Modal
        open={milestoneModal.open}
        onClose={() => setMilestoneModal({ open: false, goalId: '' })}
        title="Add Milestone"
        description="Break your goal into achievable steps"
        footer={
          <div className="flex gap-2">
            <Button variant="primary" onClick={handleAddMilestone} className="flex-1">
              Add Milestone
            </Button>
            <Button variant="secondary" onClick={() => setMilestoneModal({ open: false, goalId: '' })}>
              Cancel
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            label="Milestone Title"
            placeholder="e.g. Complete first chapter"
            value={milestoneName}
            onChange={e => setMilestoneName(e.target.value)}
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleAddMilestone()}
          />
          <Input
            label="Due Date (optional)"
            type="date"
            value={milestoneDate}
            onChange={e => setMilestoneDate(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}
