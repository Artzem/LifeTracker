import { cn } from '@/utils/helpers'
import type { TaskGroup } from '@/utils/taskMetadata'
// Clicking the active group again clears the filter and shows everything.
export function TaskFilters({ group, onChange }: { group: TaskGroup; onChange: (group: TaskGroup) => void }) {
  return <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/70 p-1" role="group" aria-label="Filter tasks">
    {(['academic', 'personal'] as const).map(value => <button key={value} aria-pressed={group === value} onClick={() => onChange(group === value ? 'all' : value)} className={cn('flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize', group === value ? 'bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-300 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200')}>{value}</button>)}
  </div>
}
