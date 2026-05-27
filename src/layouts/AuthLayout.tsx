import React from 'react'
import { Outlet } from 'react-router-dom'
import { Zap } from '@/components/ui/Icons'

export const AuthLayout: React.FC = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
    {/* Left branding panel */}
    <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 relative overflow-hidden flex-col items-center justify-center p-12">
      <div className="absolute inset-0 bg-gradient-to-br from-brand-500/20 to-transparent" />
      <div className="relative z-10 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-6 shadow-lg">
          <Zap className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">LifeTracker</h1>
        <p className="text-brand-200 text-lg mb-8 text-balance max-w-xs">
          Your personal productivity OS. Track habits, crush goals, master your time.
        </p>
        <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto">
          {['Tasks', 'Habits', 'Goals'].map(item => (
            <div key={item} className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
              <p className="text-white text-xs font-medium">{item}</p>
            </div>
          ))}
        </div>
      </div>
      {/* Decorative circles */}
      <div className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
      <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/5" />
    </div>

    {/* Right auth form */}
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-slate-900 dark:text-slate-100">LifeTracker</span>
        </div>
        <Outlet />
      </div>
    </div>
  </div>
)
