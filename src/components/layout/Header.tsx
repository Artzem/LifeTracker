import React from 'react'
import { motion } from 'framer-motion'
import { Sun, Moon, Bell } from '@/components/ui/Icons'
import { useTheme } from '@/context/ThemeContext'
import { format } from 'date-fns'

interface HeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
}

export const Header: React.FC<HeaderProps> = ({ title, description, actions }) => {
  const { resolvedTheme, toggleTheme } = useTheme()
  const today = format(new Date(), 'EEEE, MMMM d')

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm sticky top-0 z-30"
    >
      <div>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-none">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{description ?? today}</p>
        )}
        {!description && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{today}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {actions}

        <button
          className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {resolvedTheme === 'dark'
            ? <Sun className="h-4 w-4" />
            : <Moon className="h-4 w-4" />
          }
        </button>
      </div>
    </motion.header>
  )
}
