'use client';
import { useLocal } from '@/lib/bus';
import { allProblems, loadMe, NO_MINE, SEEDS, type Mine, type StoredProblem } from '@/lib/problems';
import { loadAccount } from '@/accounts/account';

export const useProblems = () => useLocal(allProblems, SEEDS);
/** The account on this phone, or null. */
export const useAccount = () => useLocal(loadAccount, null);

/**
 * What this phone added to each post (me too, saved, answers). Read after the page loads,
 * so the server and the first browser render match (no hydration errors). Never call loadMe() while rendering.
 */
export function useMineAll(list: StoredProblem[]): (id: string) => Mine {
  const map = useLocal(() => Object.fromEntries(list.map((p) => [p.id, loadMe(p.id)])) as Record<string, Mine>, {} as Record<string, Mine>, [list]);
  return (id) => map[id] ?? NO_MINE;
}
