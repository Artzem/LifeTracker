import { useMemo, useState } from 'react'
import { useClasses } from '@/context/ClassesContext'
import { useTasks } from '@/hooks/useTasks'
import { unlabeledClassTasks } from '@/utils/taskMetadata'
import { taskField } from './TaskCategoryFields'
import type { AcademicClass } from '@/types'
function ClassRow({ item, onSave, onRemove, disabled }: { item: AcademicClass; onSave: (item: AcademicClass) => Promise<void>; onRemove: () => Promise<void>; disabled: boolean }) {
  const [name, setName] = useState(item.name)
  const [color, setColor] = useState(item.color)
  return <form onSubmit={e => {e.preventDefault();void onSave({...item, name: name.trim(), color})}} className="flex gap-2 items-center">
    <input aria-label={`Name of ${item.name}`} required maxLength={80} className={taskField} value={name} onChange={e => setName(e.target.value)} />
    <input aria-label={`Color of ${item.name}`} type="color" className="w-10 h-10 shrink-0 rounded bg-transparent" value={color} onChange={e => setColor(e.target.value)} />
    <button disabled={disabled || !name.trim()} className="text-xs text-violet-400 disabled:opacity-40">Save</button><button type="button" disabled={disabled} onClick={() => void onRemove()} className="text-xs text-rose-400 disabled:opacity-40">Remove</button>
  </form>
}
export function ClassSettings() {
  const { classes, saved, discovered, loading, error, save, reload } = useClasses()
  const { tasks, updateTask } = useTasks()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#8b5cf6')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [repaired, setRepaired] = useState(0)
  // Tasks that name a class in their title but do not store it. They already
  // render with the right badge; saving the link makes filters and history
  // survive a title edit.
  const unlabeled = useMemo(() => unlabeledClassTasks(tasks, classes), [tasks, classes])
  async function commit(next: AcademicClass[]) {
    setBusy(true);setActionError('')
    try { await save(next) } catch { setActionError('Could not save classes. Please try again.'); throw new Error('Could not save classes') } finally { setBusy(false) }
  }
  const attempt = async (next: AcademicClass[]) => { try { await commit(next) } catch { /* error displayed inline */ } }
  const applyClasses = async () => {
    setBusy(true);setActionError('');setRepaired(0)
    try {
      if (discovered.length) await save([...saved, ...discovered])
      for (const { task, item } of unlabeled) {
        await updateTask(task.id, { category: 'academic', class_id: item.id, is_academic: true })
      }
      setRepaired(unlabeled.length)
    } catch { setActionError('Could not label every task. Please retry — the ones already saved are kept.') }
    finally { setBusy(false) }
  }
  return <section className="card p-5 space-y-3"><h2 className="font-semibold text-slate-800 dark:text-slate-100">Academic classes</h2><p className="text-xs text-slate-400">Use the same class colors in every planner. Removing a class preserves existing task history.</p>
    {loading && <p role="status" className="text-sm text-slate-400">Loading classes…</p>}{(error || actionError) && <p role="alert" className="text-sm text-rose-500">{error || actionError} {error && <button type="button" onClick={() => void reload()} className="ml-2 underline">Retry</button>}</p>}
    {saved.filter(c => !c.archived).map(c => <ClassRow key={`${c.id}:${c.name}:${c.color}`} item={c} disabled={busy || loading || !!error} onSave={next => attempt(saved.map(item => item.id === next.id ? next : item))} onRemove={() => attempt(saved.map(item => item.id === c.id ? {...item, archived:true} : item))} />)}
    {(discovered.length > 0 || unlabeled.length > 0) && <div className="rounded-xl border border-violet-200 dark:border-violet-900/50 bg-violet-50 dark:bg-violet-950/20 p-3 space-y-2">
      <p className="text-xs text-slate-600 dark:text-slate-300">
        {discovered.length > 0 && <>Found in your task titles: <strong>{discovered.map(c => c.name).join(', ')}</strong>. They already show up in the filters — add them to keep them. </>}
        {unlabeled.length > 0 && <>{unlabeled.length} task{unlabeled.length === 1 ? '' : 's'} name a class without storing it.</>}
      </p>
      <button type="button" disabled={busy || loading || !!error} onClick={() => void applyClasses()} className="text-sm font-semibold text-violet-500 disabled:opacity-40">
        {busy ? 'Saving…' : discovered.length > 0 ? `Add ${discovered.length} class${discovered.length === 1 ? '' : 'es'} and label ${unlabeled.length} task${unlabeled.length === 1 ? '' : 's'}` : `Label ${unlabeled.length} task${unlabeled.length === 1 ? '' : 's'}`}
      </button>
    </div>}
    {repaired > 0 && unlabeled.length === 0 && <p role="status" className="text-xs text-emerald-500">Labelled {repaired} task{repaired === 1 ? '' : 's'}.</p>}
    <form onSubmit={async e => {e.preventDefault();if(!name.trim())return;try { await commit([...saved,{id:crypto.randomUUID(),name:name.trim(),color}]);setName('') } catch { /* displayed */ }}} className="flex gap-2 items-center pt-2"><input aria-label="New class name" required maxLength={80} className={taskField} placeholder="New class name" value={name} onChange={e => setName(e.target.value)} /><input aria-label="New class color" type="color" className="w-10 h-10 shrink-0 bg-transparent" value={color} onChange={e => setColor(e.target.value)} /><button disabled={busy || loading || !!error} className="text-sm font-semibold text-violet-400 disabled:opacity-40">Add</button></form>
  </section>
}
