import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, parseISO, isValid } from 'date-fns'
import { cn } from '@/utils/helpers'
import {
  Check, X, ChevronDown, ChevronRight, ExternalLink,
  Code, BookOpen, Lightbulb, RotateCw, Pencil,
} from '@/components/ui/Icons'
import { TimeScrollInput } from '@/components/ui/TimeScrollInput'
import { TASK_CATEGORIES } from '@/constants/taskCategories'

function catFromPattern(p: string | null): string {
  return p?.startsWith('category:') ? p.slice(9) : ''
}
import { useLeetCode } from '@/hooks/useLeetCode'
import type { Task } from '@/types'
import type { LCSession, Confidence } from '@/services/leetcodeService'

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

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Hard:   'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
}

const CONFIDENCE_OPTIONS: { value: Confidence; label: string; emoji: string; desc: string }[] = [
  { value: 1, label: 'Struggled',  emoji: '😰', desc: 'Review tomorrow' },
  { value: 2, label: 'Got It',     emoji: '😊', desc: 'Review in 7 days' },
  { value: 3, label: 'Confident',  emoji: '🚀', desc: 'Review in 30 days' },
]

// ── Sub-components ────────────────────────────────────────────────────────────

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; badge?: string; badgeColor?: string }> =
  ({ icon, title, badge, badgeColor }) => (
    <div className="flex items-center gap-2 mb-2">
      <span className="text-slate-400">{icon}</span>
      <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">{title}</span>
      {badge && (
        <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', badgeColor)}>
          {badge}
        </span>
      )}
    </div>
  )

const ConfidencePicker: React.FC<{
  label: string
  selected: Confidence | null
  onSelect: (c: Confidence) => void
}> = ({ label, selected, onSelect }) => (
  <div className="mb-3">
    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">{label}</p>
    <div className="flex gap-2">
      {CONFIDENCE_OPTIONS.map(opt => (
        <button key={opt.value} onClick={() => onSelect(opt.value)}
          className={cn(
            'flex-1 flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl border-2 transition-all text-center',
            selected === opt.value
              ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40'
              : 'border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-700'
          )}>
          <span className="text-lg">{opt.emoji}</span>
          <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">{opt.label}</span>
          <span className="text-[9px] text-slate-400">{opt.desc}</span>
        </button>
      ))}
    </div>
  </div>
)

// ── Session content (expanded) ────────────────────────────────────────────────

const SessionContent: React.FC<{
  session: LCSession
  done: boolean
  onComplete: (newConf: Confidence, reviewConf: Confidence | null) => void
}> = ({ session, done, onComplete }) => {
  const [newConf, setNewConf]       = useState<Confidence | null>(null)
  const [reviewConf, setReviewConf] = useState<Confidence | null>(null)
  const [logging, setLogging]       = useState(false)

  const canSubmit = newConf !== null && (session.reviewItem === null || reviewConf !== null)

  const handleLog = () => {
    if (!canSubmit) return
    onComplete(newConf!, reviewConf)
    setLogging(false)
  }

  if (done) {
    return (
      <div className="mt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
        <Check size={14} />
        Session complete — great work!
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-4">

      {/* Notes */}
      {session.notes.length > 0 && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 px-3 py-2.5 space-y-1">
          {session.notes.map((note, i) => (
            <p key={i} className="text-xs text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
              <span className="mt-0.5 shrink-0">•</span>{note}
            </p>
          ))}
        </div>
      )}

      {/* Topic progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-violet-500 rounded-full transition-all"
            style={{ width: `${(session.topicProgress.done / session.topicProgress.total) * 100}%` }}
          />
        </div>
        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
          {session.topicProgress.done}/{session.topicProgress.total} {session.topicName}
        </span>
      </div>

      {/* Review problem */}
      {session.reviewItem ? (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-900/10 p-3">
          <SectionHeader
            icon={<RotateCw size={13} />}
            title="Review"
            badge="30 min"
            badgeColor="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
          />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {session.reviewItem.problem.name}
                </span>
                <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0', DIFFICULTY_COLORS[session.reviewItem.problem.difficulty])}>
                  {session.reviewItem.problem.difficulty}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{session.reviewItem.problem.pattern}</p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">{session.reviewItem.focusTip}</p>
              <p className="text-[10px] text-slate-400 mt-1">
                Last solved: {format(parseISO(session.reviewItem.lastDate), 'MMM d')}
              </p>
            </div>
            <a href={session.reviewItem.problem.url} target="_blank" rel="noopener noreferrer"
              className="shrink-0 p-1.5 rounded-lg text-slate-300 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors">
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/30 p-3">
          <SectionHeader icon={<RotateCw size={13} />} title="Review" badge="30 min" badgeColor="bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400" />
          <p className="text-xs text-slate-400 italic">No problems due for review yet — they'll appear here based on your spaced repetition schedule.</p>
        </div>
      )}

      {/* New problem */}
      <div className="rounded-xl border border-violet-200 dark:border-violet-800/50 bg-violet-50/50 dark:bg-violet-900/10 p-3">
        <SectionHeader
          icon={<Code size={13} />}
          title="New Problem"
          badge="1 hour"
          badgeColor="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400"
        />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                {session.newProblem.name}
              </span>
              <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0', DIFFICULTY_COLORS[session.newProblem.difficulty])}>
                {session.newProblem.difficulty}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{session.newProblem.pattern}</p>
            <details className="group">
              <summary className="text-[10px] font-medium text-violet-600 dark:text-violet-400 cursor-pointer list-none flex items-center gap-1 w-fit">
                <ChevronRight size={11} className="group-open:rotate-90 transition-transform" />
                Hint (try without first)
              </summary>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 italic pl-3">
                {session.newProblem.hint}
              </p>
            </details>
          </div>
          <a href={session.newProblem.url} target="_blank" rel="noopener noreferrer"
            className="shrink-0 p-1.5 rounded-lg text-slate-300 hover:text-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors">
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Concept preview */}
      <div className="rounded-xl border border-sky-200 dark:border-sky-800/50 bg-sky-50/50 dark:bg-sky-900/10 p-3">
        <SectionHeader
          icon={<Lightbulb size={13} />}
          title="Concept Preview"
          badge="30 min"
          badgeColor="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400"
        />
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {session.conceptPreview.title}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
          {session.conceptPreview.description}
        </p>
        <a href={session.conceptPreview.resourceUrl} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 bg-sky-100 dark:bg-sky-900/30 hover:bg-sky-200 dark:hover:bg-sky-900/50 px-2.5 py-1 rounded-lg transition-colors mb-2">
          <ExternalLink size={11} />
          {session.conceptPreview.resourceLabel}
        </a>
        <p className="text-[10px] text-sky-600 dark:text-sky-400 font-medium">
          {session.conceptPreview.tomorrowHint}
        </p>
      </div>

      {/* Completion flow */}
      <AnimatePresence>
        {logging ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Log this session</p>

            <ConfidencePicker
              label={`New problem: ${session.newProblem.name}`}
              selected={newConf}
              onSelect={setNewConf}
            />

            {session.reviewItem && (
              <ConfidencePicker
                label={`Review: ${session.reviewItem.problem.name}`}
                selected={reviewConf}
                onSelect={setReviewConf}
              />
            )}

            <div className="flex gap-2">
              <button
                onClick={handleLog}
                disabled={!canSubmit}
                className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors"
              >
                Complete Session
              </button>
              <button
                onClick={() => setLogging(false)}
                className="px-3 py-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        ) : (
          <button
            onClick={() => setLogging(true)}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-violet-200 dark:border-violet-800/50 text-violet-600 dark:text-violet-400 text-xs font-semibold hover:bg-violet-50 dark:hover:bg-violet-950/20 hover:border-violet-400 dark:hover:border-violet-600 transition-all"
          >
            Mark Session Complete
          </button>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

function parseRawTimes(desc: string | null): { rawFrom: string; rawTo: string } {
  if (!desc) return { rawFrom: '', rawTo: '' }
  const range = desc.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/)
  if (range) return { rawFrom: range[1], rawTo: range[2] }
  const single = desc.match(/^(\d{1,2}:\d{2})/)
  if (single) return { rawFrom: single[1], rawTo: '' }
  return { rawFrom: '', rawTo: '' }
}

export const LeetCodeSessionCard: React.FC<{
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, from: string, to: string, title?: string, category?: string | null) => void
  date: Date
}> = ({ task, onToggle, onDelete, onUpdate, date }) => {
  const [expanded, setExpanded] = useState(false)
  const [editingTime, setEditingTime]   = useState(false)
  const [editFrom, setEditFrom]         = useState('')
  const [editTo, setEditTo]             = useState('')
  const [editTitle, setEditTitle]       = useState('')
  const [editCategory, setEditCategory] = useState('')
  const { getSession, logNewProblem, logReviewProblem } = useLeetCode()

  const session: LCSession = useMemo(() => getSession(date), [getSession, date])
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

  const handleComplete = (newConf: Confidence, reviewConf: Confidence | null) => {
    logNewProblem(session.newProblem.id, newConf, date)
    if (reviewConf !== null && session.reviewItem) {
      logReviewProblem(session.reviewItem.problem.id, reviewConf, date)
    }
    onToggle(task.id)
  }

  return (
    <motion.div layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className={cn(
        'group border-b border-slate-100 dark:border-slate-800/60 last:border-0 py-2.5 px-1',
        done && 'opacity-60'
      )}
    >
      {/* ── Row header ── */}
      <div className="flex items-center gap-3">
        {/* Done toggle */}
        <button onClick={() => done ? onToggle(task.id) : setExpanded(true)}
          className={cn(
            'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
            done
              ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-400'
              : 'border-slate-300 dark:border-slate-600 hover:border-violet-500 hover:scale-110'
          )}>
          {done && <Check size={10} className="text-white" />}
        </button>

        {/* Time — hidden while editing */}
        {timeDisplay && !editingTime && (
          <span className={cn('text-xs font-mono text-slate-400 dark:text-slate-500 w-36 flex-shrink-0 tabular-nums', done && 'line-through opacity-40')}>
            {timeDisplay}
          </span>
        )}

        {/* Edit mode vs. view mode */}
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
            <button onClick={() => setExpanded(v => !v)}
              className="flex-1 flex items-center gap-2 text-left min-w-0">
              <span className={cn('text-sm font-semibold text-violet-700 dark:text-violet-400', done && 'line-through text-slate-400 dark:text-slate-500')}>
                {task.title}
              </span>
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full shrink-0">
                {session.topicName}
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

      {/* ── Expanded session ── */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <SessionContent session={session} done={done} onComplete={handleComplete} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
