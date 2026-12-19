import type { Contributor } from './types';
import { emit } from '@/lib/bus';

/** Sample profiles so the directory is not empty. Invented people, clearly labelled. */
export const SAMPLE_CONTRIBUTORS: Contributor[] = [
  { id: 'c-1', sample: true, name: 'Aline M.', headline: 'Final-year business student', location: 'Huye', roles: ['researcher', 'interviewer'], skills: ['interviews', 'Kinyarwanda', 'survey'], languages: ['Kinyarwanda', 'English', 'French'], availability: 'now', about: 'Likes talking to market sellers and writing clear notes.', verified: true, completed: 6, outcomes: 4 },
  { id: 'c-2', sample: true, name: 'Eric N.', headline: 'Web developer', location: 'Kigali', roles: ['developer', 'designer'], skills: ['web', 'whatsapp', 'forms'], languages: ['Kinyarwanda', 'English'], availability: 'this-week', about: 'Builds light pages that work on cheap phones.', verified: true, completed: 9, outcomes: 6 },
  { id: 'c-3', sample: true, name: 'Diane U.', headline: 'Marketing graduate', location: 'Kigali', roles: ['marketer', 'sales'], skills: ['social', 'copywriting', 'whatsapp'], languages: ['Kinyarwanda', 'English'], availability: 'now', about: 'Writes short messages people answer.', verified: false, completed: 3, outcomes: 1 },
  { id: 'c-4', sample: true, name: 'Jean Paul K.', headline: 'Agribusiness specialist', location: 'Huye', roles: ['sector', 'supplier', 'business'], skills: ['farming', 'storage', 'markets'], languages: ['Kinyarwanda', 'French'], availability: 'this-week', about: 'Ten years working with smallholder farmers and cooperatives.', verified: true, completed: 12, outcomes: 9 },
  { id: 'c-5', sample: true, name: 'Grace I.', headline: 'Accountant', location: 'Musanze', roles: ['accountant', 'business'], skills: ['bookkeeping', 'pricing', 'spreadsheets'], languages: ['Kinyarwanda', 'English'], availability: 'later', about: 'Helps small sellers see what is left after costs.', verified: true, completed: 5, outcomes: 3 },
  { id: 'c-6', sample: true, name: 'Patrick H.', headline: 'Transport and logistics analyst', location: 'Kigali', roles: ['sector', 'researcher', 'supplier'], skills: ['transport', 'fuel', 'delivery'], languages: ['Kinyarwanda', 'English'], availability: 'now', about: 'Knows how moto and delivery routes work in the city.', verified: false, completed: 2, outcomes: 1 },
  { id: 'c-7', sample: true, name: 'Sandrine B.', headline: 'Graphic designer', location: 'Huye', roles: ['designer'], skills: ['logo', 'branding', 'posters'], languages: ['Kinyarwanda', 'English', 'French'], availability: 'this-week', about: 'Simple, clear identity for small businesses.', verified: true, completed: 8, outcomes: 5 },
  { id: 'c-8', sample: true, name: 'Olivier T.', headline: 'Community field worker', location: 'Gikondo', roles: ['interviewer', 'researcher', 'sector'], skills: ['water', 'sanitation', 'community'], languages: ['Kinyarwanda'], availability: 'now', about: 'Works with neighbourhood groups on water and sanitation.', verified: false, completed: 4, outcomes: 2 },
];

const KEY = 'echo:contributor:me';
export function loadMyProfile(): Contributor | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null') as Contributor | null; } catch { return null; }
}
export function saveMyProfile(c: Contributor) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* ignore */ } emit(); }
export const allContributors = (): Contributor[] => { const me = loadMyProfile(); return me ? [me, ...SAMPLE_CONTRIBUTORS] : SAMPLE_CONTRIBUTORS; };

import type { TeamPlan } from './types';
const TKEY = (id: string) => `echo:team:${id}`;
export function loadTeam(id: string): TeamPlan | null {
  try { return JSON.parse(localStorage.getItem(TKEY(id)) || 'null') as TeamPlan | null; } catch { return null; }
}
export function saveTeam(id: string, t: TeamPlan) { try { localStorage.setItem(TKEY(id), JSON.stringify(t)); } catch { /* ignore */ } emit(); }
