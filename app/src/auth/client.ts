import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * The Supabase client, or null when login is not connected yet (no keys set).
 * Only the public URL and the public anon key are used here; the database rules decide what anyone may do.
 * The library (about 65 KB compressed) is downloaded only when it is needed, never on screens that don't sign in.
 */
let client: Promise<SupabaseClient | null> | undefined;

export function supabase(): Promise<SupabaseClient | null> {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key && /^https?:\/\//.test(url) && typeof window !== 'undefined'
    ? import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'echo:auth' } }))
    : Promise.resolve(null);
  return client;
}

/** True when this build has login keys. */
export const loginReady = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
