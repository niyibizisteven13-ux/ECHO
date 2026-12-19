'use client';
import { useMemo } from 'react';
import { loadMyProfile } from '@/contributors/data';
import { allWork, type WorkItem } from '@/contributors/work';
import { useLocal } from '@/lib/bus';
import { allProblems, SEEDS } from '@/lib/problems';

export function useWork(): { items: WorkItem[]; problems: typeof SEEDS } {
  const problems = useLocal(allProblems, SEEDS);
  const items = useLocal(() => allWork(problems), [] as WorkItem[], [problems]);
  return useMemo(() => ({ items, problems }), [items, problems]);
}
export const useMe = () => useLocal(() => loadMyProfile(), null);
