import { format, isSameMonth } from 'date-fns'
import { useClasses } from '@/context/ClassesContext'
import { taskColor } from '@/utils/taskMetadata'
import { calendarSegments } from '@/utils/calendarLayout'
import { planningDetails, planningRange } from '@/utils/monthlyPlanner'
import { cn } from '@/utils/helpers'
import type { Task } from '@/types'
export function DurationCalendar({ days, month, selectedDate, entries, onDay, onAdd, onEdit }: {
  days: Date[]; month: Date; selectedDate: string; entries: Task[]
  onDay: (date: string) => void; onAdd: (date: string) => void; onEdit: (task: Task) => void
}) {
  const { classes } = useClasses()
  const today = format(new Date(), 'yyyy-MM-dd')
  return <div>{Array.from({ length: days.length / 7 }, (_, week) => {
    const rowDays = days.slice(week * 7, week * 7 + 7)
    const dates = rowDays.map(day => format(day, 'yyyy-MM-dd'))
    const segments = calendarSegments(entries, dates)
    const lanes = Math.max(0, ...segments.map(s => s.lane + 1))
    return <div key={dates[0]} className="relative border-b border-slate-100 dark:border-slate-800" style={{ minHeight: Math.max(125, 44 + lanes * 29 + 8) }}>
      <div className="absolute inset-0 grid grid-cols-7">{rowDays.map((day, i) => <div key={dates[i]} className={cn('border-r border-slate-100 dark:border-slate-800/80 p-1.5', !isSameMonth(day, month) && 'bg-slate-50/60 dark:bg-slate-950/40', dates[i] === selectedDate && 'bg-violet-50/70 dark:bg-violet-950/20 ring-1 ring-inset ring-violet-500')}>
        <div className="flex justify-between"><button aria-label={`Show plans for ${format(day, 'MMMM d, yyyy')}`} aria-pressed={dates[i] === selectedDate} onClick={() => onDay(dates[i])} className={cn('w-7 h-7 rounded-full text-xs font-semibold', dates[i] === today ? 'bg-violet-600 text-white' : isSameMonth(day, month) ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400 dark:text-slate-600')}>{format(day, 'd')}</button><button aria-label={`Add task for ${format(day, 'MMMM d')}`} onClick={() => onAdd(dates[i])} className="px-1 text-slate-400 hover:text-violet-500">+</button></div>
      </div>)}</div>
      <div className="relative grid grid-cols-7 gap-y-1 pt-11 pb-2 pointer-events-none" style={{ gridTemplateRows: `repeat(${Math.max(1, lanes)}, 25px)` }}>{segments.map(s => {
        const note = planningDetails(s.task)?.kind === 'note'
        const done = s.task.status === 'done'
        const overdue = !note && !done && planningRange(s.task)!.end < today
        const color = note ? '#f59e0b' : taskColor(s.task, classes)
        const range = planningRange(s.task)!
        return <button key={s.task.id} onClick={() => onEdit(s.task)} title={`${s.task.title} · ${range.start} – ${range.end}${overdue ? ' · Overdue' : done ? ' · Done' : ''}`} aria-label={`${s.task.title}, ${range.start} to ${range.end}${overdue ? ', overdue' : done ? ', completed' : ''}`} className={cn('pointer-events-auto mx-0.5 px-2 flex items-center text-left text-[10px] font-semibold border overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400', !s.continuesBefore && 'rounded-l-md', !s.continuesAfter && 'rounded-r-md', done && 'opacity-50 line-through', overdue && 'ring-1 ring-rose-500')} style={{ gridColumn: `${s.start + 1} / ${s.end + 2}`, gridRow: s.lane + 1, color, backgroundColor: `${color}28`, borderColor: `${color}70` }}>
          <span className="truncate">{s.continuesBefore ? '‹ ' : ''}{done && !note ? '✓ ' : overdue ? '! ' : ''}{s.task.title}{s.continuesAfter ? ' ›' : ''}</span>
        </button>
      })}</div>
    </div>
  })}</div>
}
