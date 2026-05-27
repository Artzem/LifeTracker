import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronRight } from '@/components/ui/Icons'
import { Droppable, Draggable } from '@hello-pangea/dnd'
import { TaskCard } from './TaskCard'
import { cn } from '@/utils/helpers'
import type { Task } from '@/types'

interface TaskSectionProps {
  id: string
  title: string
  tasks: Task[]
  onComplete: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  defaultOpen?: boolean
  badge?: string
  badgeColor?: string
}

export const TaskSection: React.FC<TaskSectionProps> = ({
  id,
  title,
  tasks,
  onComplete,
  onEdit,
  onDelete,
  defaultOpen = true,
  badge,
  badgeColor = 'text-slate-500',
}) => {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 mb-2 w-full text-left group"
      >
        <div className="text-slate-400 dark:text-slate-500 transition-transform duration-150">
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </div>
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {title}
        </span>
        {badge && (
          <span className={cn('text-xs font-medium ml-1', badgeColor)}>
            {badge}
          </span>
        )}
        {tasks.length > 0 && (
          <span className="ml-auto text-xs text-slate-400 dark:text-slate-600 font-medium">
            {tasks.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <Droppable droppableId={id}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={cn(
                    'space-y-1.5 min-h-[2px] rounded-xl transition-colors duration-150',
                    snapshot.isDraggingOver && 'bg-brand-50/50 dark:bg-brand-950/20 p-1'
                  )}
                >
                  <AnimatePresence mode="popLayout">
                    {tasks.map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(drag, dragSnapshot) => (
                          <div
                            ref={drag.innerRef}
                            {...drag.draggableProps}
                            className={cn(dragSnapshot.isDragging && 'opacity-80 rotate-1 scale-[1.02]')}
                          >
                            <TaskCard
                              task={task}
                              onComplete={onComplete}
                              onEdit={onEdit}
                              onDelete={onDelete}
                              dragHandleProps={drag.dragHandleProps ?? {}}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                  </AnimatePresence>
                  {provided.placeholder}
                  {tasks.length === 0 && (
                    <div className="py-3 text-center text-xs text-slate-400 dark:text-slate-600">
                      No tasks here
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
