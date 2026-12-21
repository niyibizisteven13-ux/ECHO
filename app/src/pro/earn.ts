/**
 * Counting the work on this phone, and Pro in practice. Once accounts are live the server's claim_pro()
 * decides (0007_pro.sql); this file never decides anything the server would not.
 */
import type { Account } from '@/accounts/types';
import { loadMyProfile, saveMyProfile } from '@/contributors/data';
import { emit } from '@/lib/bus';
import { loadComments } from '@/lib/comments';
import { loadMine } from '@/lib/problems';
import { PROVEN_METOO, earned, type ProStats } from './standard';

const DAY = 86_400_000;

function solvedHere(id: string): boolean {
  try { const s = JSON.parse(localStorage.getItem('echo:solve:' + id) || 'null'); return !!s?.done; } catch { return false; }
}

/** Answers: comments written on this phone on other people's posts. */
function answersHere(mineIds: Set<string>): number {
  let n = 0;
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith('echo:comments:')) continue;
      const id = k.slice('echo:comments:'.length);
      if (mineIds.has(id)) continue;
      n += loadComments(id).filter((c) => c.mine).length;
    }
  } catch { /* ignore */ }
  return n;
}

export function localStats(account: Account | null, now = Date.now()): ProStats {
  const mine = loadMine();
  const ids = new Set(mine.map((p) => p.id));
  return {
    posts: mine.length,
    // Other people's me too: the poster's own counts as one when they had it themselves.
    proven: mine.filter((p) => (p.evidence?.affected ?? 0) - (p.origin === 'direct' ? 1 : 0) >= PROVEN_METOO).length,
    answers: answersHere(ids),
    solved: mine.filter((p) => solvedHere(p.id)).length,
    days: account ? Math.max(0, Math.floor((now - account.createdAt) / DAY)) : 0,
    reports: 0,
  };
}

export interface ProStatus { since: number; practice: boolean }
const KEY = 'echo:pro';
export function loadPro(): ProStatus | null {
  try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); return x && typeof x.since === 'number' ? x : null; } catch { return null; }
}

export type ClaimResult = { ok: true; status: ProStatus } | { ok: false; message: string };

/**
 * Become Pro when the standard is met. Pro opens the pro dashboard and lists you as a helper people can ask
 * (paid help stays in practice mode: no money moves).
 */
export function claimPro(account: Account | null, stats: ProStats, now = Date.now()): ClaimResult {
  if (!account) return { ok: false, message: 'Create an account first.' };
  if (!earned(stats)) return { ok: false, message: 'Not yet. Finish every line first.' };
  const status: ProStatus = { since: loadPro()?.since ?? now, practice: true };
  try { localStorage.setItem(KEY, JSON.stringify(status)); } catch { return { ok: false, message: 'This phone is full.' }; }
  if (!loadMyProfile()) {
    saveMyProfile({ id: 'me', name: account.org || account.name, headline: account.bio?.slice(0, 80) || 'Tornship Pro', location: account.area ?? '',
      roles: [], skills: [], languages: [], availability: 'now', about: '', verified: false, completed: 0, outcomes: 0 });
  }
  emit();
  return { ok: true, status };
}
