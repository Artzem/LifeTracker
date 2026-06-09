import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/utils/helpers'
import { Check, X, ChevronDown, Lightbulb, Pencil } from '@/components/ui/Icons'
import { TimeScrollInput } from '@/components/ui/TimeScrollInput'
import { TASK_CATEGORIES } from '@/constants/taskCategories'

function catFromPattern(p: string | null): string {
  return p?.startsWith('category:') ? p.slice(9) : ''
}
import { useDataCamp } from '@/hooks/useDataCamp'
import { DC_COURSE } from '@/services/dataCampService'
import type { Task } from '@/types'
import type { DCSession } from '@/services/dataCampService'

// ── Helpers ───────────────────────────────────────────────────────────────────

function to12(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const dh = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${dh}:${m.toString().padStart(2, '0')} ${ampm}`
}

function parseTimeRange(desc: string | null): string | null {
  if (!desc) return null
  const m = desc.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/)
  if (m) return `${to12(m[1])} – ${to12(m[2])}`
  const s = desc.match(/^(\d{1,2}:\d{2})/)
  if (s) return to12(s[1])
  return null
}

// ── Session content ───────────────────────────────────────────────────────────

const SessionContent: React.FC<{
  session: DCSession
  done: boolean
  date: Date
  onCompleteDay: (dayNum: number) => void
  onToggleExercise: (id: string) => void
}> = ({ session, done, date, onCompleteDay, onToggleExercise }) => {
  const { currentDay, completedExercises, dayProgress, dayComplete, allComplete, overallProgress } = session

  if (allComplete && done) {
    return (
      <div className="mt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
        <Check size={14} /> Course complete — Working with the OpenAI API ✓
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-4">

      {/* Overall progress bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all"
            style={{ width: `${(overallProgress.completedDays / overallProgress.totalDays) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
          Day {overallProgress.completedDays}/{overallProgress.totalDays}
        </span>
      </div>

      {/* Day header */}
      <div className="rounded-xl border border-green-200 dark:border-green-800/50 bg-green-50/50 dark:bg-green-900/10 p-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-green-600 dark:text-green-400">
                Day {currentDay.day} of {DC_COURSE.length}
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                {dayProgress.xpEarned}/{dayProgress.xpTotal} XP
              </span>
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{currentDay.title}</p>
          </div>
          {dayComplete && !done && (
            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800">
              All done!
            </span>
          )}
        </div>

        {/* XP progress bar */}
        <div className="h-1.5 bg-green-100 dark:bg-green-900/30 rounded-full overflow-hidden mb-3">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${dayProgress.xpTotal > 0 ? (dayProgress.xpEarned / dayProgress.xpTotal) * 100 : 0}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="h-full bg-green-500 rounded-full"
          />
        </div>

        {/* Exercise checklist */}
        <div className="space-y-2">
          {currentDay.exercises.map(ex => {
            const checked = completedExercises.includes(ex.id)
            return (
              <button
                key={ex.id}
                onClick={() => onToggleExercise(ex.id)}
                className="w-full flex items-center gap-3 text-left group/ex"
              >
                <div className={cn(
                  'w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all',
                  checked
                    ? 'bg-green-500 border-green-500'
                    : 'border-slate-300 dark:border-slate-600 group-hover/ex:border-green-400'
                )}>
                  {checked && <Check size={9} className="text-white" />}
                </div>
                <span className={cn(
                  'flex-1 text-xs transition-colors',
                  checked
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-700 dark:text-slate-300'
                )}>
                  {ex.title}
                </span>
                <span className={cn(
                  'text-[10px] font-semibold tabular-nums flex-shrink-0 transition-colors',
                  checked ? 'text-green-500' : 'text-slate-400'
                )}>
                  +{ex.xp} XP
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Concept */}
      <div className="rounded-xl border border-sky-200 dark:border-sky-800/50 bg-sky-50/50 dark:bg-sky-900/10 p-3">
        <div className="flex items-center gap-2 mb-1">
          <Lightbulb size={13} className="text-slate-400" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">Concept</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">{currentDay.concept}</p>
        {currentDay.note && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1.5 font-medium">
            Note: {currentDay.note}
          </p>
        )}
      </div>

      {/* Locked next day preview */}
      {!dayComplete && overallProgress.completedDays < overallProgress.totalDays && (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
          Complete all exercises to unlock Day {currentDay.day + 1}
        </p>
      )}

      {/* Complete day button */}
      {dayComplete && !done && (
        <button
          onClick={() => onCompleteDay(currentDay.day)}
          className="w-full py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors"
        >
          Complete Day {currentDay.day} → Unlock Day {currentDay.day + 1 <= DC_COURSE.length ? currentDay.day + 1 : '(done)'}
        </button>
      )}
    </div>
  )
}

// ── Main card ─────────────────────────────────────────────────────────────────

function parseRawTimes(desc: string | null): { rawFrom: string; rawTo: string } {
  if (!desc) return { rawFrom: '', rawTo: '' }
  const range = desc.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/)
  if (range) return { rawFrom: range[1], rawTo: range[2] }
  const single = desc.match(/^(\d{1,2}:\d{2})/)
  if (single) return { rawFrom: single[1], rawTo: '' }
  return { rawFrom: '', rawTo: '' }
}

export const DataCampCard: React.FC<{
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, from: string, to: string, title?: string, category?: string | null) => void
  date: Date
}> = ({ task, onToggle, onDelete, onUpdate, date }) => {
  const [expanded, setExpanded]         = useState(false)
  const [editingTime, setEditingTime]   = useState(false)
  const [editFrom, setEditFrom]         = useState('')
  const [editTo, setEditTo]             = useState('')
  const [editTitle, setEditTitle]       = useState('')
  const [editCategory, setEditCategory] = useState('')
  const { getSession, toggleExercise, completeDay } = useDataCamp()

  const session: DCSession = useMemo(() => getSession(), [getSession])
  const timeDisplay = parseTimeRange(task.description)
  const done = task.status === 'done'

  const openTimeEdit = () => {
    const { rawFrom, rawTo } = parseRawTimes(task.description)
    setEditFrom(rawFrom)
    setEditTo(rawTo)
    setEditTitle(task.title)
    setEditCategory(catFromPattern(task.recurrence_pattern))
    setEditingTime(true)
  }

  const handleCompleteDay = (dayNum: number) => {
    completeDay(dayNum, date)
    onToggle(task.id)
  }

  return (
    <motion.div
      layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className={cn('group border-b border-slate-100 dark:border-slate-800/60 last:border-0 py-2.5 px-1', done && 'opacity-60')}
    >
      {/* Row header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => done ? onToggle(task.id) : setExpanded(true)}
          className={cn(
            'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
            done
              ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-400'
              : 'border-slate-300 dark:border-slate-600 hover:border-green-500 hover:scale-110'
          )}
        >
          {done && <Check size={10} className="text-white" />}
        </button>

        {timeDisplay && !editingTime && (
          <span className={cn('text-xs font-mono text-slate-400 dark:text-slate-500 w-36 flex-shrink-0 tabular-nums', done && 'line-through opacity-40')}>
            {timeDisplay}
          </span>
        )}

        {editingTime ? (
          <div className="flex-1 flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center gap-1">
              <select value={editCategory} onChange={e => setEditCategory(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 rounded px-1.5 py-1 outline-none text-slate-500 dark:text-slate-400 cursor-pointer shrink-0">
                {TASK_CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <input type="text" value={editTitle} onChange={e => setEditTitle(e.target.value)}
                placeholder="Task name…"
                className="flex-1 min-w-0 text-xs bg-slate-50 dark:bg-slate-800 rounded px-2 py-1 outline-none text-slate-700 dark:text-slate-200 placeholder:text-slate-300 dark:placeholder:text-slate-600" />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <TimeScrollInput value={editFrom} onChange={setEditFrom} />
              <span className="text-slate-300 text-xs">–</span>
              <TimeScrollInput value={editTo} onChange={setEditTo} />
              <button
                onClick={() => { onUpdate(task.id, editFrom, editTo, editTitle || undefined, editCategory || null); setEditingTime(false) }}
                className="text-xs px-2 py-1 bg-violet-600 text-white rounded font-medium hover:bg-violet-700 shrink-0">Save</button>
              <button onClick={() => setEditingTime(false)} className="text-slate-300 hover:text-slate-500 shrink-0"><X size={13} /></button>
            </div>
          </div>
        ) : (
          <>
            <button onClick={() => setExpanded(v => !v)} className="flex-1 flex items-center gap-2 text-left min-w-0">
              <span className={cn('text-sm font-semibold text-green-700 dark:text-green-400', done && 'line-through text-slate-400 dark:text-slate-500')}>
                {task.title}
              </span>
              <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full shrink-0">
                📊 Day {session.currentDay.day}
              </span>
              <ChevronDown size={13} className={cn('text-slate-300 transition-transform shrink-0', expanded && 'rotate-180')} />
            </button>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              <button onClick={openTimeEdit} className="p-1 rounded text-slate-300 hover:text-violet-500">
                <Pencil size={12} />
              </button>
              <button onClick={() => onDelete(task.id)} className="p-1 rounded text-slate-300 hover:text-rose-400">
                <X size={12} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Expanded content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <SessionContent
              session={session}
              done={done}
              date={date}
              onCompleteDay={handleCompleteDay}
              onToggleExercise={toggleExercise}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
