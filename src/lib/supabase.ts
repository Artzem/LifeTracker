import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured =
  !!supabaseUrl && supabaseUrl !== 'https://your-project.supabase.co' &&
  !!supabaseAnonKey && supabaseAnonKey !== 'your-anon-key-here'

// Use placeholder values when not configured so the module loads without crashing.
// All protected routes check isSupabaseConfigured before making any real calls.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
)
