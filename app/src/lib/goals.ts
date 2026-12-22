import type { IconName } from '@/ui/Icon';

/**
 * The 17 UN Sustainable Development Goals, as topics on Home (Steven, 22 Dec 2026).
 * Each shows one word under its circle (Steven: "use that one word given only").
 */
/** Five goals have their own line icons, drawn only in the topic row (ui/Topics.tsx). */
export type GoalIcon = IconName | 'heart' | 'equal' | 'sun' | 'wave' | 'scale';
export interface Goal { n: number; id: string; short: string; icon: GoalIcon }

export const GOALS: Goal[] = [
  { n: 1, id: 'poverty', short: 'Poverty', icon: 'money' },
  { n: 2, id: 'hunger', short: 'Hunger', icon: 'basket' },
  { n: 3, id: 'health', short: 'Health', icon: 'heart' },
  { n: 4, id: 'education', short: 'Education', icon: 'book' },
  { n: 5, id: 'equality', short: 'Equality', icon: 'users' },
  { n: 6, id: 'water', short: 'Water', icon: 'drop' },
  { n: 7, id: 'energy', short: 'Energy', icon: 'bolt' },
  { n: 8, id: 'work', short: 'Work', icon: 'briefcase' },
  { n: 9, id: 'innovation', short: 'Innovation', icon: 'wrench' },
  { n: 10, id: 'fairness', short: 'Fairness', icon: 'equal' },
  { n: 11, id: 'cities', short: 'Cities', icon: 'building' },
  { n: 12, id: 'consumption', short: 'Consumption', icon: 'repeat' },
  { n: 13, id: 'climate', short: 'Climate', icon: 'sun' },
  { n: 14, id: 'oceans', short: 'Oceans', icon: 'wave' },
  { n: 15, id: 'land', short: 'Land', icon: 'sprout' },
  { n: 16, id: 'peace', short: 'Peace', icon: 'scale' },
  { n: 17, id: 'partnerships', short: 'Partnerships', icon: 'handshake' },
];
