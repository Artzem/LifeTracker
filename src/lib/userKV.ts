import { supabase } from './supabase'

export async function kvGet<T>(userId: string, key: string, fallback: T, strict = false): Promise<T> {
  try {
    const { data, error } = await supabase
      .from('user_kv')
      .select('data')
      .eq('user_id', userId)
      .eq('key', key)
      .maybeSingle()
    if (error) throw error
    if (!data) return fallback
    return data.data as T
  } catch (error) {
    if (strict) throw error
    return fallback
  }
}

export async function kvSet(userId: string, key: string, value: unknown, strict = false): Promise<void> {
  try {
    const { error } = await supabase
      .from('user_kv')
      .upsert(
        { user_id: userId, key, data: value, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,key' }
      )
    if (error) throw error
  } catch (error) {
    if (strict) throw error
    // Older callers retain their local cache fallback.
  }
}
