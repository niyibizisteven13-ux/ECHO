'use client';
import { useEffect, useState } from 'react';
import { loadAccount, saveAccount } from '@/accounts/account';
import type { Account } from '@/accounts/types';
import { supabase } from './client';
import { merge, pullProfile, pushProfile } from './profile';

export interface Session { ready: boolean; userId: string | null; email: string | null }

/** Who is signed in, kept up to date. */
export function useSession(): Session {
  const [s, set] = useState<Session>({ ready: false, userId: null, email: null });
  useEffect(() => {
    let stop = () => {}, gone = false;
    supabase().then((sb) => {
      if (gone) return;
      if (!sb) { set({ ready: true, userId: null, email: null }); return; }
      sb.auth.getSession().then(({ data }) => { if (!gone) set({ ready: true, userId: data.session?.user.id ?? null, email: data.session?.user.email ?? null }); });
      const { data } = sb.auth.onAuthStateChange((_e, session) => set({ ready: true, userId: session?.user.id ?? null, email: session?.user.email ?? null }));
      stop = () => data.subscription.unsubscribe();
    });
    return () => { gone = true; stop(); };
  }, []);
  return s;
}

const say = (msg?: string) => {
  const m = (msg ?? '').toLowerCase();
  if (m.includes('rate') || m.includes('seconds')) return 'Wait a minute, then try again.';
  if (m.includes('expired') || m.includes('invalid') || m.includes('token')) return 'Wrong or old code.';
  return 'Could not connect. Try again.';
};

/** Email a 6-digit code. */
export async function sendCode(email: string): Promise<{ ok: boolean; message?: string }> {
  const sb = await supabase();
  if (!sb) return { ok: false, message: 'Login is not open yet.' };
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  return error ? { ok: false, message: say(error.message) } : { ok: true };
}

/** Check the code, then bring the profile to this phone (or send this phone's profile up). */
export async function verifyCode(email: string, code: string): Promise<{ ok: boolean; hasAccount?: boolean; message?: string }> {
  const sb = await supabase();
  if (!sb) return { ok: false, message: 'Login is not open yet.' };
  const { data, error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
  const userId = data.user?.id;
  if (error || !userId) return { ok: false, message: say(error?.message) };
  const server = await pullProfile(sb, userId).catch(() => null);
  const local = loadAccount();
  const m = merge(local, server);
  if (m.account) {
    const a = { ...m.account, userId };
    saveAccount(a);
    if (m.push) await pushProfile(sb, userId, a).catch(() => false);
  }
  return { ok: true, hasAccount: !!m.account };
}

/** Save the profile to the server too, when signed in. Quietly keeps it on the phone if the server is not reachable. */
export async function syncProfile(a: Account): Promise<boolean> {
  const sb = await supabase();
  if (!sb || !a.userId) return false;
  return pushProfile(sb, a.userId, a).catch(() => false);
}

/** End the session and remove the account from this phone. */
export async function signOut() {
  await (await supabase())?.auth.signOut().catch(() => {});
  saveAccount(null);
}
