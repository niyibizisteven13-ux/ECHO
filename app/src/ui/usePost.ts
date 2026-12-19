'use client';
import { businessPotential, problemConfidence, shouldStop, solutionEvidence, statusOf } from '@/evidence/score';
import { emptyEvidence } from '@/evidence/types';
import { useLocal } from '@/lib/bus';
import { evidenceFor, loadMe, solutionFor, type StoredProblem } from '@/lib/problems';

const NONE = { experienced: false, answers: null, saved: false } as const;

/** Everything a screen needs to show one post: what I added, the counts, the three scores and the stop call. */
export function usePost(p: StoredProblem) {
  const mine = useLocal(() => loadMe(p.id), { ...NONE }, [p.id]);
  const sol = useLocal(() => solutionFor(p.id), { asked: 0, yes: 0, orders: 0, paid: 0, repeat: 0 }, [p.id]);
  const ev = evidenceFor(p, mine) ?? emptyEvidence();
  const origin = p.origin ?? 'community';
  const conf = problemConfidence(ev, origin);
  return { mine, ev, sol, origin, conf, biz: businessPotential(ev), solv: solutionEvidence(sol), status: statusOf(conf), stop: shouldStop(ev, sol) };
}

export const ago = (at: number) => {
  if (at < 1e11) return '';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd';
};
