import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Zap, CheckCircle, Copy, ExternalLink } from '@/components/ui/Icons'

const Step: React.FC<{ number: number; title: string; children: React.ReactNode }> = ({ number, title, children }) => (
  <div className="flex gap-4">
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center mt-0.5">
      {number}
    </div>
    <div className="flex-1 pb-6 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">{title}</p>
      <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">{children}</div>
    </div>
  </div>
)

const CodeBlock: React.FC<{ children: string }> = ({ children }) => {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(children)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="relative group">
      <pre className="bg-slate-900 dark:bg-slate-950 text-slate-200 text-xs rounded-xl p-3 pr-10 overflow-x-auto leading-relaxed">
        <code>{children}</code>
      </pre>
      <button
        onClick={copy}
        className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors opacity-0 group-hover:opacity-100"
        title="Copy"
      >
        {copied ? <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  )
}

export const Setup: React.FC = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-lg"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg">
          <Zap className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">LifeTracker</h1>
          <p className="text-sm text-rose-500 font-medium">Setup required</p>
        </div>
      </div>

      <div className="card p-6 space-y-5">
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50">
          <p className="text-sm text-amber-800 dark:text-amber-300 font-medium">
            Missing Supabase environment variables.
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
            Follow the steps below to connect your database — takes about 2 minutes.
          </p>
        </div>

        <div className="space-y-5">
          <Step number={1} title="Create a free Supabase project">
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-brand-600 dark:text-brand-400 hover:underline font-medium"
            >
              Open supabase.com/dashboard <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <p>Create a new project and wait for it to be ready (~1 min).</p>
          </Step>

          <Step number={2} title="Run the database schema">
            <p>Go to <strong>SQL Editor</strong> in your project and paste the contents of:</p>
            <CodeBlock>supabase/schema.sql</CodeBlock>
            <p>Click <strong>Run</strong> to create all tables and policies.</p>
          </Step>

          <Step number={3} title="Get your API keys">
            <p>Go to <strong>Settings → API</strong> and copy your Project URL and anon key.</p>
          </Step>

          <Step number={4} title="Create your .env file">
            <p>In the project root, create a file named <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">.env</code> with:</p>
            <CodeBlock>{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here`}</CodeBlock>
          </Step>

          <Step number={5} title="Restart the dev server">
            <p>Stop and restart to pick up the new env vars:</p>
            <CodeBlock>{`npm run dev`}</CodeBlock>
            <p className="text-emerald-600 dark:text-emerald-400 font-medium">
              The app will load automatically once the keys are set.
            </p>
          </Step>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 dark:text-slate-600 mt-4">
        This screen only appears when VITE_SUPABASE_URL is not configured.
      </p>
    </motion.div>
  </div>
)
