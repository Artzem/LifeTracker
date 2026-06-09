import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { cn } from '@/utils/helpers'
import { Check, X, ChevronDown, ExternalLink, RotateCw, BookOpen, Lightbulb, Pencil } from '@/components/ui/Icons'
import { TimeScrollInput } from '@/components/ui/TimeScrollInput'
import { TASK_CATEGORIES } from '@/constants/taskCategories'

function catFromPattern(p: string | null): string {
  return p?.startsWith('category:') ? p.slice(9) : ''
}
import { useReactSession } from '@/hooks/useReactSession'
import type { Task } from '@/types'
import type { ReactSession, Confidence } from '@/services/reactSessionService'
import { REACT_CURRICULUM, CSS_REVIEW_LIST } from '@/services/reactSessionService'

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

const TYPE_COLORS = {
  concept: 'bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400',
  project: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const CONFIDENCE_OPTIONS: { value: Confidence; emoji: string; label: string; desc: string }[] = [
  { value: 1, emoji: '😕', label: 'Confused',   desc: 'Review tomorrow' },
  { value: 2, emoji: '🙂', label: 'Understood', desc: 'Review in 5 days' },
  { value: 3, emoji: '💪', label: 'Solid',      desc: 'Review in 21 days' },
]

// ── Confidence picker ─────────────────────────────────────────────────────────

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
            'flex-1 flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl border-2 transition-all',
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

// ── Session content ───────────────────────────────────────────────────────────

const SessionContent: React.FC<{
  session: ReactSession
  done: boolean
  onComplete: (topicConf: Confidence, reviewConf: Confidence | null) => void
}> = ({ session, done, onComplete }) => {
  const [topicConf, setTopicConf]   = useState<Confidence | null>(null)
  const [reviewConf, setReviewConf] = useState<Confidence | null>(null)
  const [logging, setLogging]       = useState(false)

  const canSubmit = topicConf !== null && (session.reviewItem === null || reviewConf !== null)

  if (done || session.alreadyCompletedToday) {
    return (
      <div className="mt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
        <Check size={14} /> Topic complete — next up: {REACT_CURRICULUM[session.topicIdx + 1]?.title ?? 'You finished the curriculum! 🎉'}
      </div>
    )
  }

  return (
    <div className="mt-3 space-y-4">

      {/* Notes */}
      {session.notes.length > 0 && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 px-3 py-2.5 space-y-1">
          {session.notes.map((n, i) => (
            <p key={i} className="text-xs text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
              <span className="mt-0.5 shrink-0">•</span>{n}
            </p>
          ))}
        </div>
      )}

      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div className="h-full bg-violet-500 rounded-full transition-all"
            style={{ width: `${(session.progress.done / session.progress.total) * 100}%` }} />
        </div>
        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
          {session.progress.done}/{session.progress.total} topics
        </span>
      </div>

      {/* CSS Review */}
      {session.reviewItem && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-900/10 p-3">
          <div className="flex items-center gap-2 mb-2">
            <RotateCw size={13} className="text-slate-400" />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">CSS Review</span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">~{session.reviewItem.topic.estimatedMinutes} min</span>
            <span className="text-[10px] text-slate-400 ml-auto">
              {session.cssReviewIdx + 1}/{CSS_REVIEW_LIST.length}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
            {session.reviewItem.topic.title}
          </p>
          <p className="text-[11px] text-amber-700 dark:text-amber-400 italic mb-2">
            {session.reviewItem.focusTip}
          </p>
          <div className="rounded-lg bg-amber-100/60 dark:bg-amber-900/20 px-3 py-2 mb-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">Exercise</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{session.reviewItem.topic.exercise}</p>
          </div>
          <a href={session.reviewItem.topic.resourceUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-700 bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-200 dark:hover:bg-amber-900/50 px-2.5 py-1 rounded-lg transition-colors">
            <ExternalLink size={11} />
            {session.reviewItem.topic.resourceLabel}
          </a>
        </div>
      )}

      {/* Current topic */}
      <div className="rounded-xl border border-violet-200 dark:border-violet-800/50 bg-violet-50/50 dark:bg-violet-900/10 p-3">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={13} className="text-slate-400" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            {session.currentTopic.type === 'project' ? 'Build' : 'Learn'}
          </span>
          <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', TYPE_COLORS[session.currentTopic.type])}>
            {session.currentTopic.type === 'project' ? 'Project' : 'Concept'}
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400 ml-auto">
            ~{session.currentTopic.estimatedMinutes} min
          </span>
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">{session.currentTopic.title}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2 leading-relaxed">{session.currentTopic.description}</p>
            <div className="rounded-lg bg-violet-100/60 dark:bg-violet-900/20 px-3 py-2 mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-1">Exercise</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{session.currentTopic.exercise}</p>
            </div>
            <a href={session.currentTopic.resourceUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-700 bg-violet-100 dark:bg-violet-900/30 hover:bg-violet-200 dark:hover:bg-violet-900/50 px-2.5 py-1 rounded-lg transition-colors">
              <ExternalLink size={11} />
              {session.currentTopic.resourceLabel}
            </a>
          </div>
        </div>
      </div>

      {/* Completion */}
      <AnimatePresence>
        {logging ? (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">How did it go?</p>
            <ConfidencePicker
              label={session.currentTopic.title}
              selected={topicConf}
              onSelect={setTopicConf}
            />
            {session.reviewItem && (
              <ConfidencePicker
                label={`CSS Review: ${session.reviewItem.topic.title}`}
                selected={reviewConf}
                onSelect={setReviewConf}
              />
            )}
            <div className="flex gap-2">
              <button onClick={() => { if (canSubmit) { onComplete(topicConf!, reviewConf); setLogging(false) } }}
                disabled={!canSubmit}
                className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors">
                Mark Complete → Next Topic
              </button>
              <button onClick={() => setLogging(false)}
                className="px-3 py-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors">
                Cancel
              </button>
            </div>
          </motion.div>
        ) : (
          <button onClick={() => setLogging(true)}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-violet-200 dark:border-violet-800/50 text-violet-600 dark:text-violet-400 text-xs font-semibold hover:bg-violet-50 dark:hover:bg-violet-950/20 hover:border-violet-400 transition-all">
            Mark Topic Complete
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

export const ReactSessionCard: React.FC<{
  task: Task
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onUpdate: (id: string, from: string, to: string, title?: string, category?: string | null) => void
  date: Date
}> = ({ task, onToggle, onDelete, onUpdate, date }) => {
  const [expanded, setExpanded] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [editFrom, setEditFrom]       = useState('')
  const [editTo, setEditTo]           = useState('')
  const [editTitle, setEditTitle]     = useState('')
  const [editCategory, setEditCategory] = useState('')
  const { getSession, completeCurrentTopic, completeReview } = useReactSession()

  const session: ReactSession = useMemo(() => getSession(date), [getSession, date])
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

  const handleComplete = (topicConf: Confidence, reviewConf: Confidence | null) => {
    completeCurrentTopic(topicConf, date)
    if (reviewConf !== null && session.reviewItem) {
      completeReview(session.reviewItem.topicIdx, reviewConf, date)
    }
    onToggle(task.id)
  }

  return (
    <motion.div layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className={cn('group border-b border-slate-100 dark:border-slate-800/60 last:border-0 py-2.5 px-1', done && 'opacity-60')}
    >
      <div className="flex items-center gap-3">
        <button onClick={() => done ? onToggle(task.id) : setExpanded(true)}
          className={cn(
            'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
            done ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-400' : 'border-slate-300 dark:border-slate-600 hover:border-violet-500 hover:scale-110'
          )}>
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
              <span className={cn('text-sm font-semibold text-violet-700 dark:text-violet-400', done && 'line-through text-slate-400 dark:text-slate-500')}>
                {task.title}
              </span>
              <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full shrink-0">
                ⚛️ {session.currentTopic.title}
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

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <SessionContent session={session} done={done} onComplete={handleComplete} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
