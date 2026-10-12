import { TaskFilters } from '@/components/tasks/TaskFilters'
import { taskCategory } from '@/utils/taskMetadata'
import React, { useState } from 'react'
import { DragDropContext, type DropResult } from '@hello-pangea/dnd'
import { motion } from 'framer-motion'
import { Plus, CheckSquare } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { TaskSection } from '@/components/tasks/TaskSection'
import { TaskForm } from '@/components/tasks/TaskForm'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { PageLoader, EmptyState } from '@/components/ui/Spinner'
import { useTasks } from '@/hooks/useTasks'
import { useAuth } from '@/context/AuthContext'
import type { Task } from '@/types'

export const Tasks: React.FC = () => {
  const { user } = useAuth()
  const {
    tasks, loading, error, todayTasks, overdueTasks, thisWeekTasks, backlogTasks, completedTasks,
    createTask, updateTask, deleteTask, completeTask, reorderTasks,
  } = useTasks()

  const [categoryFilter, setCategoryFilter] = useState('all')
  const [classFilter, setClassFilter] = useState('all')
  const matches = (t:Task) => (categoryFilter === 'all' || taskCategory(t) === categoryFilter) && (classFilter === 'all' || t.class_id === classFilter)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const openCreate = () => { setEditingTask(null); setModalOpen(true) }
  const openEdit = (task: Task) => { setEditingTask(task); setModalOpen(true) }
  const closeModal = () => { setModalOpen(false); setEditingTask(null) }

  const handleSubmit = async (data: Partial<Task>) => {
    if (!user) return
    if (editingTask) {
      await updateTask(editingTask.id, data)
    } else {
      await createTask({ ...data as Omit<Task, 'id' | 'created_at' | 'updated_at'>, user_id: user.id })
    }
    closeModal()
  }

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return

    const sectionMap: Record<string, Task[]> = {
      overdue: [...overdueTasks.filter(matches)],
      today: [...todayTasks.filter(matches)],
      week: [...thisWeekTasks.filter(matches)],
      backlog: [...backlogTasks.filter(matches)],
      done: [...completedTasks.filter(matches)],
    }

    const srcId = result.source.droppableId
    const dstId = result.destination.droppableId
    const srcList = sectionMap[srcId]
    const dstList = srcId === dstId ? srcList : sectionMap[dstId]

    if (!srcList) return

    const [moved] = srcList.splice(result.source.index, 1)
    dstList.splice(result.destination.index, 0, moved)

    const reordered = Object.values(sectionMap).flat()
    await reorderTasks(reordered)
  }

  if (loading) return <PageLoader />

  return (
    <div className="animate-fade-in">
      <Header
        title="Tasks"
        description={`${tasks.filter(t => t.status !== 'done').length} remaining`}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        }
      />

      <div className="p-6 max-w-3xl mx-auto">
        <TaskFilters category={categoryFilter} classId={classFilter} onChange={(cat,id) => {setCategoryFilter(cat);setClassFilter(id)}} />
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-sm">
            {error}
          </div>
        )}

        {tasks.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="h-7 w-7" />}
            title="No tasks yet"
            description="Create your first task to get started tracking your work"
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Create your first task
              </Button>
            }
          />
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              {overdueTasks.length > 0 && (
                <TaskSection
                  id="overdue"
                  title="Overdue"
                  tasks={overdueTasks.filter(matches)}
                  onComplete={completeTask}
                  onEdit={openEdit}
                  onDelete={deleteTask}
                  badgeColor="text-rose-500"
                  badge={`${overdueTasks.length}`}
                />
              )}
              <TaskSection
                id="today"
                title="Today"
                tasks={todayTasks.filter(matches)}
                onComplete={completeTask}
                onEdit={openEdit}
                onDelete={deleteTask}
              />
              <TaskSection
                id="week"
                title="This Week"
                tasks={thisWeekTasks.filter(matches)}
                onComplete={completeTask}
                onEdit={openEdit}
                onDelete={deleteTask}
                defaultOpen={true}
              />
              <TaskSection
                id="backlog"
                title="Backlog"
                tasks={backlogTasks.filter(matches)}
                onComplete={completeTask}
                onEdit={openEdit}
                onDelete={deleteTask}
                defaultOpen={false}
              />
              {completedTasks.length > 0 && (
                <TaskSection
                  id="done"
                  title="Completed"
                  tasks={completedTasks.filter(matches)}
                  onComplete={completeTask}
                  onEdit={openEdit}
                  onDelete={deleteTask}
                  defaultOpen={false}
                  badgeColor="text-emerald-500"
                />
              )}
            </motion.div>
          </DragDropContext>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingTask ? 'Edit Task' : 'New Task'}
      >
        <TaskForm
          task={editingTask}
          onSubmit={handleSubmit}
          onCancel={closeModal}
        />
      </Modal>
    </div>
  )
}
