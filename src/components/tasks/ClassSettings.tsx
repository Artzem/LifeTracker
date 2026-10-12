import { useState } from 'react'
import { useClasses } from '@/context/ClassesContext'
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
  const { classes, loading, error, save, reload } = useClasses()
  const [name, setName] = useState('')
  const [color, setColor] = useState('#8b5cf6')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  async function commit(next: AcademicClass[]) {
    setBusy(true);setActionError('')
    try { await save(next) } catch { setActionError('Could not save classes. Please try again.'); throw new Error('Could not save classes') } finally { setBusy(false) }
  }
  const attempt = async (next: AcademicClass[]) => { try { await commit(next) } catch { /* error displayed inline */ } }
  return <section className="card p-5 space-y-3"><h2 className="font-semibold text-slate-800 dark:text-slate-100">Academic classes</h2><p className="text-xs text-slate-400">Use the same class colors in every planner. Removing a class preserves existing task history.</p>
    {loading && <p role="status" className="text-sm text-slate-400">Loading classes…</p>}{(error || actionError) && <p role="alert" className="text-sm text-rose-500">{error || actionError} {error && <button type="button" onClick={() => void reload()} className="ml-2 underline">Retry</button>}</p>}
    {classes.filter(c => !c.archived).map(c => <ClassRow key={`${c.id}:${c.name}:${c.color}`} item={c} disabled={busy || loading || !!error} onSave={next => attempt(classes.map(item => item.id === next.id ? next : item))} onRemove={() => attempt(classes.map(item => item.id === c.id ? {...item, archived:true} : item))} />)}
    <form onSubmit={async e => {e.preventDefault();if(!name.trim())return;try { await commit([...classes,{id:crypto.randomUUID(),name:name.trim(),color}]);setName('') } catch { /* displayed */ }}} className="flex gap-2 items-center pt-2"><input aria-label="New class name" required maxLength={80} className={taskField} placeholder="New class name" value={name} onChange={e => setName(e.target.value)} /><input aria-label="New class color" type="color" className="w-10 h-10 shrink-0 bg-transparent" value={color} onChange={e => setColor(e.target.value)} /><button disabled={busy || loading || !!error} className="text-sm font-semibold text-violet-400 disabled:opacity-40">Add</button></form>
  </section>
}
