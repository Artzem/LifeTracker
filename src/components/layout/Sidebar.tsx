import React, { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar, Flame, Settings, LogOut,
  ChevronLeft, ChevronRight, ChevronDown, Zap,
  LayoutDashboard, DollarSign, TrendingUp, TrendingDown, PiggyBank,
} from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { useAuth } from '@/context/AuthContext'
import { getInitials } from '@/utils/helpers'

// ── Nav config ────────────────────────────────────────────────────────────────

const LIFE_NAV = [
  { path: '/',          label: 'Weekly',    icon: Calendar },
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/habits',    label: 'Habits',    icon: Flame },
]

const FINANCE_NAV = [
  { path: '/finance',              label: 'Overview',     icon: DollarSign },
  { path: '/finance/transactions', label: 'Transactions', icon: TrendingDown },
  { path: '/finance/goals',        label: 'Goals',        icon: PiggyBank },
]

const BOTTOM_ITEMS = [
  { path: '/settings', label: 'Settings', icon: Settings },
]

// ── App switcher dropdown ─────────────────────────────────────────────────────

const AppSwitcher: React.FC<{
  isFinance: boolean
  collapsed: boolean
  navigate: (path: string) => void
}> = ({ isFinance, collapsed, navigate }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const apps = [
    { key: 'life',    label: 'LifeTracker', emoji: '⚡', path: '/' },
    { key: 'finance', label: 'Finance',     emoji: '💰', path: '/finance' },
  ]
  const current = isFinance ? apps[1] : apps[0]

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={cn(
          'w-full flex items-center gap-2.5 px-4 py-4 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors',
          collapsed && 'justify-center px-3'
        )}
      >
        <div className={cn(
          'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm text-sm',
          isFinance
            ? 'bg-gradient-to-br from-emerald-500 to-emerald-700'
            : 'bg-gradient-to-br from-brand-500 to-brand-700'
        )}>
          <span className="text-white">{current.emoji}</span>
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.15 }}
              className="flex items-center gap-1.5 flex-1 min-w-0"
            >
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm tracking-tight truncate">
                {current.label}
              </span>
              <ChevronDown size={13} className={cn('text-slate-400 transition-transform flex-shrink-0', open && 'rotate-180')} />
            </motion.div>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-2 right-2 top-full mt-1 z-50 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden"
          >
            {apps.map(app => (
              <button key={app.key}
                onClick={() => { navigate(app.path); setOpen(false) }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors',
                  (isFinance ? app.key === 'finance' : app.key === 'life')
                    ? 'bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                )}>
                <span className="text-base">{app.emoji}</span>
                <span className="text-sm font-medium">{app.label}</span>
                {(isFinance ? app.key === 'finance' : app.key === 'life') && (
                  <span className="ml-auto text-[10px] font-semibold text-violet-500 bg-violet-100 dark:bg-violet-900/40 px-1.5 py-0.5 rounded-full">Active</span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

export const Sidebar: React.FC<{ mobileOpen?: boolean; onMobileClose?: () => void }> = ({
  mobileOpen = false,
  onMobileClose,
}) => {
  const [collapsed, setCollapsed] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isFinance = location.pathname.startsWith('/finance')
  const navItems  = isFinance ? FINANCE_NAV : LIFE_NAV

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const displayName = user?.user_metadata?.full_name ?? user?.email ?? 'User'
  const initials = getInitials(displayName)

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 232 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className={cn(
        'flex flex-col h-full bg-white dark:bg-slate-900/95 border-r border-slate-200/80 dark:border-slate-800/80 overflow-hidden flex-shrink-0',
        // Mobile: fixed overlay drawer
        'fixed inset-y-0 left-0 z-30 md:relative md:inset-auto md:translate-x-0',
        'transition-transform duration-200 ease-in-out md:transition-none',
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      )}
    >
      {/* App switcher (replaces static logo) */}
      <AppSwitcher isFinance={isFinance} collapsed={collapsed} navigate={navigate} />

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/' || item.path === '/finance'}
            className={({ isActive }) =>
              cn('sidebar-item', collapsed && 'justify-center px-2', isActive && 'sidebar-item-active')
            }
            title={collapsed ? item.label : undefined}
            onClick={onMobileClose}
          >
            <item.icon className="flex-shrink-0" style={{ width: 18, height: 18 }} />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  className="whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-2 pb-3 space-y-0.5 border-t border-slate-100 dark:border-slate-800 pt-3">
        {BOTTOM_ITEMS.map(item => (
          <NavLink key={item.path} to={item.path}
            className={({ isActive }) =>
              cn('sidebar-item', collapsed && 'justify-center px-2', isActive && 'sidebar-item-active')
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon style={{ width: 18, height: 18 }} className="flex-shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}

        {/* User */}
        <div className={cn('flex items-center gap-2.5 px-3 py-2 mt-2 rounded-xl', collapsed && 'justify-center px-2')}>
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-white">
            {initials}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate leading-none mb-0.5">
                  {displayName.split(' ')[0] || displayName.split('@')[0]}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-none">{user?.email}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!collapsed && (
              <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={handleSignOut}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0"
                title="Sign out">
                <LogOut style={{ width: 14, height: 14 }} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Collapse toggle — desktop only */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="hidden md:flex absolute top-4 -right-3 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 items-center justify-center shadow-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors z-10"
      >
        {collapsed ? <ChevronRight style={{ width: 12, height: 12 }} /> : <ChevronLeft style={{ width: 12, height: 12 }} />}
      </button>
    </motion.aside>
  )
}
