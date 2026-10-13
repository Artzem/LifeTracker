import { useClasses } from '@/context/ClassesContext'
import { CATEGORIES, taskCategory, taskColor, taskClass } from '@/utils/taskMetadata'
import type { Task } from '@/types'
export function TaskCategoryBadge({ task, hideClass = false }: { task: Task; hideClass?: boolean }) {
  const { classes } = useClasses()
  const category = taskCategory(task, classes)
  const academicClass = category === 'academic' ? taskClass(task, classes) : null
  return <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold" style={{ color: taskColor(task, classes), backgroundColor: `${taskColor(task, classes)}18` }}>{CATEGORIES.find(c => c.value === category)?.label}{academicClass && !hideClass ? ` · ${academicClass.name}` : ''}</span>
}
