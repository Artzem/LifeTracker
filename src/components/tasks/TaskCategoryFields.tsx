import { useEffect, useState } from 'react'
import { classMatchesCode, courseCodesIn, taskCategory, taskClass } from '@/utils/taskMetadata'
import { useClasses } from '@/context/ClassesContext'
import { CATEGORIES } from '@/utils/taskMetadata'
import type { Task, TaskCategory } from '@/types'

// A title naming a course ("(MADR4511W)") is an academic task: link it to the
// class instead of saving it as Other. Only applies while the category is the
// Other fallback and the user has not picked one, so an explicit choice wins.
// useState setters are stable, so this settles after one pass.
export function useCourseInference(
  title: string,
  category: TaskCategory,
  picked: boolean,
  setCategory: (category: TaskCategory) => void,
  setClassId: (classId: string | null) => void,
) {
  const { classes } = useClasses()
  useEffect(() => {
    if (picked || category !== 'other') return
    const code = courseCodesIn(title)[0]
    if (!code) return
    setCategory('academic')
    setClassId(classes.find(item => classMatchesCode(item, code.id))?.id ?? null)
  }, [title, category, picked, classes, setCategory, setClassId])
}
export const taskField = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-violet-400'
export function TaskCategoryFields({ category, classId, onChange }: {
  category: TaskCategory; classId: string | null
  onChange: (category: TaskCategory, classId: string | null) => void
}) {
  const { classes, loading, error } = useClasses()
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <label className="block text-xs font-semibold text-slate-500">Category
      <select className={`${taskField} mt-1.5`} value={category} onChange={e => onChange(e.target.value as TaskCategory, null)}>{CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
    </label>
    {category === 'academic' && <label className="block text-xs font-semibold text-slate-500">Class
      <select disabled={loading} className={`${taskField} mt-1.5`} value={classId ?? ''} onChange={e => onChange(category, e.target.value || null)}><option value="">{loading ? 'Loading classes…' : 'No class'}</option>{classes.filter(c => !c.archived || c.id === classId).map(c => <option key={c.id} value={c.id}>{c.name}{c.archived ? ' (removed)' : ''}</option>)}</select>
      {error && <span role="alert" className="text-rose-500">{error}</span>}
    </label>}
  </div>
}

export function TaskClassificationForm({ task, onSave, onClose }: { task: Task; onSave: (patch: Partial<Task>) => Promise<void>; onClose: () => void }) {
  const { classes } = useClasses()
  const [category, setCategory] = useState(taskCategory(task, classes))
  const [classId, setClassId] = useState(taskClass(task, classes)?.id ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  return <form className="space-y-4" onSubmit={async event => {
    event.preventDefault();setSaving(true);setError('')
    try { await onSave({category, class_id: category === 'academic' ? classId : null, is_academic: category === 'academic'});onClose() }
    catch { setError('Could not update category. Please try again.') }
    finally { setSaving(false) }
  }}>
    <TaskCategoryFields category={category} classId={classId} onChange={(cat,id) => {setCategory(cat);setClassId(id)}} />
    {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
    <div className="flex justify-end gap-2"><button type="button" disabled={saving} onClick={onClose} className="text-sm text-slate-400 px-3 py-2">Cancel</button><button disabled={saving} className="rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">{saving ? 'Saving…' : 'Save changes'}</button></div>
  </form>
}
