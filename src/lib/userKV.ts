import { supabase } from './supabase'

export async function kvGet<T>(userId: string, key: string, fallback: T): Promise<T> {
  try {
    const { data, error } = await supabase
      .from('user_kv')
      .select('data')
      .eq('user_id', userId)
      .eq('key', key)
      .maybeSingle()
    if (error || !data) return fallback
    return data.data as T
  } catch {
    return fallback
  }
}

export async function kvSet(userId: string, key: string, value: unknown): Promise<void> {
  try {
    await supabase
      .from('user_kv')
      .upsert(
        { user_id: userId, key, data: value, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,key' }
      )
  } catch {
    // non-critical, localStorage still holds the data
  }
}
