import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

// Check Supabase configuration
export const isSupabaseConfigured = Boolean(url && anonKey)

// Initialize Supabase
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Only email + password is used, so no OAuth/magic-link tokens arrive
        // in the URL. Existing sessions still restore from storage.
        detectSessionInUrl: false,
        storageKey: 'hanami-auth',
      },
    })
  : null

// Ensure Supabase is configured before using it
export function requireClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
    )
  }

  return supabase
}