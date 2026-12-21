'use client';
import { supabase } from '@/auth/client';

/** The signed-in person's role on the server ('member', 'contributor', 'mentor', 'admin'), or null when not signed in. */
export async function myRole(): Promise<string | null> {
  const sb = await supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  const id = data.session?.user.id;
  if (!id) return null;
  const r = await sb.from('profiles').select('role').eq('id', id).maybeSingle();
  return (r.data as { role?: string } | null)?.role ?? null;
}
