import { ClassSettings } from '@/components/tasks/ClassSettings'
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Sun, Moon, Monitor, LogOut, Bell } from '@/components/ui/Icons'
import { Header } from '@/components/layout/Header'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'
import { useFinance } from '@/hooks/useFinance'
import { useTheme, type Theme } from '@/context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/utils/helpers'

export const Settings: React.FC = () => {
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const { pastYears, setViewYear } = useFinance()
  const [signingOut, setSigningOut] = useState(false)
  const openYear = (year: number) => { setViewYear(year); navigate('/finance') }

  const displayName = user?.user_metadata?.full_name ?? ''
  const email = user?.email ?? ''

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    navigate('/login')
  }

  const THEMES: { value: Theme; label: string; icon: React.ElementType }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ]

  return (
    <div className="animate-fade-in">
      <Header title="Settings" description="Manage your account and preferences" />

      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card>
            <CardHeader title="Profile" description="Your account information" />
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-semibold text-lg flex-shrink-0">
                  {displayName ? displayName[0].toUpperCase() : email[0]?.toUpperCase() ?? '?'}
                </div>
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{displayName || 'Anonymous User'}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{email}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Profile editing coming soon. For now, update your name through Supabase Auth settings.
              </p>
            </div>
          </Card>
        </motion.div>

        <ClassSettings />
        {/* Appearance */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card>
            <CardHeader title="Appearance" description="Choose your preferred theme" />
            <div className="flex gap-2">
              {THEMES.map(t => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    'flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all text-sm',
                    theme === t.value
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  )}
                >
                  <t.icon className="h-4 w-4" />
                  <span className="text-xs font-medium">{t.label}</span>
                </button>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Notifications (placeholder) */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader title="Notifications" description="Coming soon" />
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <Bell className="h-5 w-5 text-slate-400" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Push notifications and daily reminders will be available in a future update.
              </p>
            </div>
          </Card>
        </motion.div>

        {/* AI Features (placeholder) */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card>
            <CardHeader title="AI Features" description="Powered by OpenAI — coming soon" />
            <div className="grid grid-cols-2 gap-2">
              {[
                'Smart task prioritization',
                'Weekly planning assistant',
                'Burnout detection',
                'Productivity coaching',
              ].map(feature => (
                <div key={feature} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                  <span className="text-xs text-slate-500 dark:text-slate-400">{feature}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
              Set VITE_OPENAI_API_KEY in your .env to unlock AI features when available.
            </p>
          </Card>
        </motion.div>

        {/* Danger zone */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardHeader title="Account" />
            <Button
              variant="danger"
              onClick={handleSignOut}
              loading={signingOut}
              className="w-full"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </Card>
        </motion.div>

        {/* Finance history: earlier years are kept, just hidden from the main screens */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card>
            <CardHeader title="Past years" description="Finances and trips from earlier years" />
            {pastYears.length === 0
              ? <p className="text-sm text-slate-400">No earlier years yet.</p>
              : <div className="flex flex-wrap gap-2">{pastYears.map(year => (
                  <button key={year} onClick={() => openYear(year)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400 hover:text-violet-500 transition-colors">
                    View {year}
                  </button>
                ))}</div>}
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
