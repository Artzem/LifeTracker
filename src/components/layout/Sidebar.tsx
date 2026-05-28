import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar, CheckSquare, Flame, Target, BarChart2,
  Settings, LogOut, ChevronLeft, ChevronRight, Zap, LayoutDashboard,
} from '@/components/ui/Icons'
import { cn } from '@/utils/helpers'
import { useAuth } from '@/context/AuthContext'
import { getInitials } from '@/utils/helpers'

const NAV_ITEMS = [
  { path: '/',          label: 'Weekly',     icon: Calendar },
  { path: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard },
  { path: '/habits',    label: 'Habits',     icon: Flame },
  { path: '/goals',     label: 'Projects',   icon: Target },
  { path: '/analytics', label: 'Analytics',  icon: BarChart2 },
]

const BOTTOM_ITEMS = [
  { path: '/settings', label: 'Settings', icon: Settings },
]

export const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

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
      className="relative flex flex-col h-full bg-white dark:bg-slate-900/95 border-r border-slate-200/80 dark:border-slate-800/80 overflow-hidden flex-shrink-0"
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-2.5 px-4 py-4 border-b border-slate-100 dark:border-slate-800',
        collapsed && 'justify-center px-3'
      )}>
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Zap className="h-4 w-4 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap text-sm tracking-tight"
            >
              LifeTracker
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              cn(
                'sidebar-item',
                collapsed ? 'justify-center px-2' : '',
                isActive && 'sidebar-item-active'
              )
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-4.5 w-4.5 flex-shrink-0" style={{ width: 18, height: 18 }} />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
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

      {/* Bottom section */}
      <div className="px-2 pb-3 space-y-0.5 border-t border-slate-100 dark:border-slate-800 pt-3">
        {BOTTOM_ITEMS.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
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
        <div className={cn(
          'flex items-center gap-2.5 px-3 py-2 mt-2 rounded-xl',
          collapsed && 'justify-center px-2'
        )}>
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-white">
            {initials}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate leading-none mb-0.5">
                  {displayName.split(' ')[0] || displayName.split('@')[0]}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-none">
                  {user?.email}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!collapsed && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleSignOut}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex-shrink-0"
                title="Sign out"
              >
                <LogOut style={{ width: 14, height: 14 }} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-4 -right-3 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors z-10"
      >
        {collapsed
          ? <ChevronRight style={{ width: 12, height: 12 }} />
          : <ChevronLeft style={{ width: 12, height: 12 }} />
        }
      </button>
    </motion.aside>
  )
}
