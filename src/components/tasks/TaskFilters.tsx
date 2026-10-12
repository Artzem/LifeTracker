import { useClasses } from '@/context/ClassesContext'
import { CATEGORIES } from '@/utils/taskMetadata'
export function TaskFilters({ category, classId, onChange }: { category: string; classId: string; onChange: (category: string, classId: string) => void }) {
  const { classes } = useClasses()
  const field = 'min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs text-slate-500 dark:text-slate-300'
  return <div className="flex flex-wrap gap-2"><select aria-label="Filter category" className={field} value={category} onChange={e => onChange(e.target.value, 'all')}><option value="all">All categories</option>{CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select>{(category === 'all' || category === 'academic') && <select aria-label="Filter class" className={field} value={classId} onChange={e => onChange(category, e.target.value)}><option value="all">All classes</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.archived ? ' (removed)' : ''}</option>)}</select>}</div>
}
