import type { SolveState } from '@/solve/engine';

/**
 * Echo's North Star, counted for one person: problems that reach a fix or a first sale.
 * Each step is a real thing that happened on this phone; nothing is estimated.
 */
export interface Funnel {
  /** Problems I posted. */
  posted: number;
  /** Of those, how many at least 5 people said "me too" to. */
  confirmed: number;
  /** Problems I started solving. */
  started: number;
  /** Of those, how many got at least one "yes" from the test message. */
  tested: number;
  /** Of those, how many reached a first sale or a finished fix. */
  solved: number;
}

export const CONFIRMED_AT = 5;

export function funnel(posts: { affected: number }[], solving: (SolveState | null)[]): Funnel {
  const s = solving.filter((x): x is SolveState => !!x);
  return {
    posted: posts.length,
    confirmed: posts.filter((p) => p.affected >= CONFIRMED_AT).length,
    started: solving.length,
    tested: s.filter((x) => (x.talks ?? []).some((t) => t === 'yes') || (x.yes10 ?? 0) > 0).length,
    solved: s.filter((x) => (x.sales ?? []).length > 0 || !!x.done).length,
  };
}
