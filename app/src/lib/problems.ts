import type { Problem } from '@/brain/types';

export interface StoredProblem extends Problem { id: string; at: number; sample?: boolean }

export const SEEDS: StoredProblem[] = [
  { id: 'seed-moto', at: 3, sample: true, title: 'Moto riders lose money because fuel prices change daily', body: 'Riders fill up without knowing the price at the next station, so they overpay most weeks in Kigali.', category: 'transport', area: 'Kigali' },
  { id: 'seed-water', at: 2, sample: true, title: 'No clean water near our street in Gikondo', body: 'Women walk far every morning to fetch water.', category: 'water', area: 'Gikondo' },
  { id: 'seed-tomato', at: 1, sample: true, title: 'Market sellers lose tomatoes because they spoil before sunset', body: 'Small sellers have no cool place to keep stock.', category: 'food', area: 'Nyamirambo' },
];

const KEY = 'echo:problems';

export function loadMine(): StoredProblem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as StoredProblem[]; } catch { return []; }
}

export function saveMine(list: StoredProblem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export function findProblem(id: string): StoredProblem | undefined {
  return SEEDS.find((p) => p.id === id) ?? loadMine().find((p) => p.id === id);
}
