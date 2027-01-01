import React, { useState } from 'react'
import { FinanceProvider, useFinance } from '@/hooks/useFinance'
import { TasksProvider } from '@/hooks/useTasks'
import { ClassesProvider } from '@/context/ClassesContext'
import { useLocation } from 'react-router-dom'
import { Outlet } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { Menu, Zap } from '@/components/ui/Icons'

const Layout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Mobile backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 h-12 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex-shrink-0 z-10">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu style={{ width: 20, height: 20 }} />
          </button>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <Zap style={{ width: 12, height: 12 }} className="text-white" />
            </div>
            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">LifeTracker</span>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto">
          <FinanceStatus />
          <SectionContent />
        </main>
      </div>
    </div>
  )
}

function FinanceStatus() {
  const { loading, error, reload, conflict, useServerCopy, downloadBackup, viewYear, thisYear, isPastYear, setViewYear } = useFinance()
  const { pathname } = useLocation()
  if (!pathname.startsWith('/finance')) return null
  const history = isPastYear && <div role="status" className="m-4 mb-0 flex items-center justify-between gap-3 rounded-xl border border-violet-300 bg-violet-50 dark:border-violet-900/50 dark:bg-violet-950/20 p-3 text-sm text-violet-700 dark:text-violet-300"><span>Viewing <strong>{viewYear}</strong> history</span><button className="font-semibold underline" onClick={() => setViewYear(thisYear)}>Back to {thisYear}</button></div>
  if (error) return <>{history}<div role="alert" className="m-4 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 p-3 text-sm text-amber-700 dark:text-amber-400"><p>{error}</p><p className="mt-1 text-xs text-amber-600/80 dark:text-amber-500/80">You can keep adding expenses — they are saved on this device and sent again automatically.</p><div className="mt-2 flex flex-wrap gap-3"><button className="underline" onClick={() => void reload()}>Retry now</button><button className="underline" onClick={downloadBackup}>Download backup</button>{conflict && <button className="underline" onClick={() => { if (window.confirm('Use the server copy? This browser’s current copy will remain in the backup.')) void useServerCopy() }}>Use server copy</button>}</div></div></>
  return <>{history}{loading ? <p role="status" className="m-4 text-sm text-slate-400">Loading Finance…</p> : null}</>
}
// ClassesProvider reads tasks to discover classes from their titles, so it sits inside TasksProvider.
export const AppLayout = () => <TasksProvider><ClassesProvider><FinanceProvider><Layout /></FinanceProvider></ClassesProvider></TasksProvider>

function SectionContent() {
  const { loading, data } = useFinance()
  const { pathname } = useLocation()
  // Only the very first load hides the page, so an empty list is never
  // mistaken for "no records". Edits stay enabled even when a sync fails —
  // they are kept on the device and replayed.
  if (pathname.startsWith('/finance') && loading) {
    const hasSavedData = data.buckets.length > 0 || data.transactions.length > 0 ||
      data.goals.length > 0 || data.recurring.length > 0 || data.startingBalance !== 0
    if (!hasSavedData) return null
  }
  return <Outlet />
}
