'use client';
import { allContributors } from '@/contributors/data';
import { SAMPLE_CONTRIBUTORS } from '@/contributors/data';
import { useLocal } from '@/lib/bus';
import { allProblems, SEEDS } from '@/lib/problems';
import { loadTeam } from '@/contributors/data';
import { askFor } from '@/solve/dashboard';
import { loadAccount } from '@/accounts/account';
import type { SolveState } from '@/solve/engine';

export const useProblems = () => useLocal(allProblems, SEEDS);
export const useContributors = () => useLocal(allContributors, SAMPLE_CONTRIBUTORS);
export const useTeam = (id: string) => useLocal(() => loadTeam(id), null, [id]);

export interface Active { id: string; title: string; state: SolveState | null; pct: number; ask: { text: string; cta: string } }
/** Problems I have started solving on this device. */
export function useActive(): Active[] {
  const list = useProblems();
  return useLocal(() => {
    const out: Active[] = [];
    for (const p of list) {
      try {
        const raw = localStorage.getItem('echo:solve:' + p.id);
        const team = loadTeam(p.id);
        if (!raw && !team) continue;
        const s = raw ? (JSON.parse(raw) as SolveState) : null;
        const pct = s ? (s.done ? 100 : Math.round((100 * (s.pi + 1)) / s.plan.length)) : 0;
        out.push({ id: p.id, title: p.title, state: s, pct, ask: s ? askFor(s) : { text: team?.mode === 'team' ? (team.approved ? 'Invite contributors.' : 'Approve your team plan.') : 'Start your plan.', cta: team?.mode === 'team' ? 'Open team' : 'Start' } });
      } catch { /* ignore */ }
    }
    return out;
  }, [] as Active[], [list]);
}

/** The account on this phone, or null. */
export const useAccount = () => useLocal(loadAccount, null);
