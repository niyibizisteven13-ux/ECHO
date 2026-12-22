import type { Problem } from '@/brain/types';
import { emit } from '@/lib/bus';
import { addAnswers, businessPotential, problemConfidence, type MyAnswers } from '@/evidence/score';
import { emptyEvidence, type Evidence, type Origin, type SolutionEvidence } from '@/evidence/types';
import type { Media } from '@/lib/media';
import type { DocLink } from '@/lib/doc';
import type { Goal } from '@/lib/actions';
import type { Terms } from '@/brain/deal';

export type Category = 'transport' | 'water' | 'food' | 'education' | 'money' | 'energy' | 'work' | 'other';
export const CATEGORIES: Array<{ id: Category; label: string; hue: number }> = [
  { id: 'food', label: 'Food', hue: 38 },
  { id: 'transport', label: 'Transport', hue: 205 },
  { id: 'water', label: 'Water', hue: 190 },
  { id: 'education', label: 'Education', hue: 265 },
  { id: 'money', label: 'Money', hue: 150 },
  { id: 'energy', label: 'Energy', hue: 55 },
  { id: 'work', label: 'Work', hue: 330 },
  { id: 'other', label: 'Other', hue: 170 },
];
export const hueOf = (c?: string) => CATEGORIES.find((x) => x.id === c)?.hue ?? 170;

export interface StoredProblem extends Problem {
  id: string;
  at: number;
  sample?: boolean;
  origin?: Origin;
  /** Original words from the person, kept separate from Echo's analysis. */
  quote?: string;
  /** Old posts only: identity protected. New posts always carry the poster's name (`by`). */
  anon?: boolean;
  /** The person who posted, by the name on their profile. Posts are made as yourself, like Instagram. */
  by?: { name: string; /** Checked by Tornship on the server (an admin, or a verified account). */ verified?: boolean };
  evidence?: Evidence;
  /** Credit for the original source, for social, journalism, research and organization posts. */
  source?: { name: string; url?: string; verified?: boolean; contributor?: boolean; /** Posted by an earned Pro account, under their name. */ pro?: boolean };
  /** A photo (kept on this phone) or a text card colour. None: Echo draws a picture. */
  media?: Media;
  /** Star ratings from other people (1-5): how much the problem matters. Becomes real data with accounts. */
  rating?: { sum: number; n: number };
  /** An idea that needs backing. Echo does not handle the money. */
  pitch?: { ask: number; uses: string[]; needs: Array<'money' | 'skills' | 'tools' | 'mentor'>; proof?: string; /** What the backer gets back (brain/deal.ts). */ deal?: Terms };
  /** What the poster asked for: Act, Start, Invest or Report. Their choice is the first button on the card. */
  goal?: Goal;
  /** The poster's own word for the button, from "+" (goal is then 'act'). */
  goalText?: string;
  /** People or organizations the poster tagged, without the @ (lib/mentions.ts). */
  mentions?: string[];
  /** Documents that explain the project, shared as links (PDF, Word, slides, Google Doc). Up to 3. */
  docs?: DocLink[];
}

const ev = (o: Partial<Evidence>): Evidence => ({ ...emptyEvidence(), ...o });

export const SEEDS: StoredProblem[] = [
  { id: 'seed-print', at: 8, sample: true, origin: 'direct', anon: true, category: 'education', area: 'Huye',
    rating: { sum: 38, n: 9 },
    title: 'Students cannot find affordable printing near campus', body: 'Queues are long and prices change by the hour during exams.',
    quote: 'Before every deadline I walk 25 minutes and still wait an hour to print ten pages.',
    evidence: ev({ affected: 34, interviews: 8, wouldTest: 7, wouldPay: 5, frequency: 'weekly', alternative: 'Walk to town and queue, or ask a friend', lossVerified: false, sources: 1 }) },
  { id: 'seed-pitch', at: 9, sample: true, origin: 'direct', anon: true, category: 'education', area: 'Huye',
    title: 'Pitch: a print-order service for students, needs RWF 150,000 to start', body: 'A second-year student has a printer plan and three students ready to test. She needs a printer, paper and a month of data.',
    quote: 'I have the idea and five students who said yes. I do not have the money for a printer.',
    pitch: { ask: 150000, uses: ['Second-hand printer', 'Paper and ink for one month', 'Data for orders'], needs: ['money', 'tools', 'mentor'], proof: '5 of 8 students said they would pay', deal: { kind: 'loan', months: 6 } },
    evidence: ev({ affected: 8, interviews: 5, wouldTest: 6, wouldPay: 5, frequency: 'weekly', alternative: 'Walk to town and queue', sources: 1 }) },
  { id: 'seed-tomato', at: 7, sample: true, origin: 'direct', anon: true, category: 'food', area: 'Huye',
    rating: { sum: 17, n: 5 },
    title: 'Market sellers lose fresh produce before finding buyers', body: 'Small sellers have no cool place to keep stock, so tomatoes spoil before sunset.',
    quote: 'Every week some tomatoes remain unsold and spoil.',
    evidence: ev({ affected: 18, interviews: 5, wouldTest: 3, wouldPay: 2, frequency: 'weekly', alternative: 'Discount or discard', sources: 1 }) },
  { id: 'seed-moto', at: 6, sample: true, origin: 'community', category: 'transport', area: 'Kigali',
    title: 'Moto riders overpay because fuel prices change daily', body: 'Riders fill up without knowing the price at the next station.',
    evidence: ev({ affected: 4, interviews: 1, wouldTest: 1, frequency: 'daily', alternative: 'Ask other riders', sources: 0 }) },
  { id: 'seed-water', at: 5, sample: true, origin: 'community', category: 'water', area: 'Gikondo',
    rating: { sum: 49, n: 11 },
    title: 'No clean water near our street in Gikondo', body: 'Women walk far every morning to fetch water.',
    evidence: ev({ affected: 11, interviews: 2, wouldTest: 4, wouldPay: 1, frequency: 'daily', alternative: 'Walk far or buy from vendors', sources: 0 }) },
  { id: 'seed-rooms', at: 4, sample: true, origin: 'social', category: 'education', area: 'Huye',
    title: 'Students keep asking where to find safe, cheap rooms', body: 'The same question appears again and again in public student groups before each term.',
    source: { name: 'Public student groups (sample)' },
    evidence: ev({ affected: 2, interviews: 0, frequency: 'monthly', alternative: 'Ask in groups', sources: 1 }) },
  { id: 'seed-maize', at: 3, sample: true, origin: 'journalism', category: 'food', area: 'Eastern Province',
    title: 'Farmers lose part of the maize harvest in storage', body: 'Moisture and pests damage grain stored at home.',
    source: { name: 'News report (sample)' },
    evidence: ev({ affected: 6, interviews: 2, wouldTest: 2, wouldPay: 1, frequency: 'monthly', alternative: 'Dry in the sun and hope', lossVerified: false, sources: 2 }) },
  { id: 'seed-foodloss', at: 2, sample: true, origin: 'organization', category: 'food', area: 'Rwanda',
    title: 'Challenge: cut food loss between farm and market', body: 'An organization asks for tested ideas that reduce spoilage for small sellers.',
    source: { name: 'Partner organization (sample)' },
    evidence: ev({ affected: 9, interviews: 3, wouldTest: 3, wouldPay: 2, frequency: 'weekly', sources: 2 }) },
  { id: 'seed-update', at: 1, sample: true, origin: 'update', category: 'education', area: 'Huye',
    title: 'CampusPrint: three students asked to test a print-order service', body: 'Next step is to confirm a supplier can deliver tomorrow.',
    evidence: ev({ affected: 34, interviews: 8, wouldTest: 7, wouldPay: 5, frequency: 'weekly', sources: 1 }) },
];

const KEY = 'echo:problems';
export function loadMine(): StoredProblem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as StoredProblem[]; } catch { return []; }
}
export function saveMine(list: StoredProblem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
  emit();
}
export const allProblems = (): StoredProblem[] => [...loadMine(), ...SEEDS];
export function findProblem(id: string): StoredProblem | undefined {
  return SEEDS.find((p) => p.id === id) ?? loadMine().find((p) => p.id === id);
}

/** What this person added to a post on this device. Becomes real data once accounts exist. */
export interface Mine { experienced: boolean; answers: MyAnswers | null; saved: boolean; correction?: string; /** 1 to 5 stars: how much this problem matters to me. */ rating?: number }
const MKEY = (id: string) => `echo:me:${id}`;
/** What a post shows before this phone's own data is read (and on the server). */
export const NO_MINE: Mine = Object.freeze({ experienced: false, answers: null, saved: false }) as Mine;
export function loadMe(id: string): Mine {
  try { return { experienced: false, answers: null, saved: false, ...JSON.parse(localStorage.getItem(MKEY(id)) || '{}') }; } catch { return { experienced: false, answers: null, saved: false }; }
}
export function saveMe(id: string, m: Mine) {
  try { localStorage.setItem(MKEY(id), JSON.stringify(m)); } catch { /* ignore */ }
  emit();
}

/** Evidence shown for a post: the stored counts plus what this person added. */
export function evidenceFor(p: StoredProblem, m: Mine): Evidence {
  let e = p.evidence ?? emptyEvidence();
  if (m.answers) e = addAnswers(e, m.answers);
  else if (m.experienced) e = { ...e, affected: e.affected + 1 };
  if (m.correction) e = { ...e, corrections: e.corrections + 1 };
  return e;
}

/** How strong a post is: problem confidence plus business potential. Used to rank Top problems, Proven and Discover. */
export const strength = (p: StoredProblem, m: Mine): number => { const e = evidenceFor(p, m); return problemConfidence(e, p.origin ?? 'community') + businessPotential(e); };

/** The star rating shown on a post: everyone's stars plus mine, out of 5, one decimal. */
export function ratingFor(p: StoredProblem, m: Pick<Mine, 'rating'>): { avg: number; n: number } {
  const mine = m.rating && m.rating >= 1 && m.rating <= 5 ? Math.round(m.rating) : 0;
  const sum = (p.rating?.sum ?? 0) + mine, n = (p.rating?.n ?? 0) + (mine ? 1 : 0);
  return { avg: n ? Math.round((sum / n) * 10) / 10 : 0, n };
}

/** Solution evidence read from the Solve path state saved on this device. */
export function solutionFor(id: string): SolutionEvidence {
  try {
    const s = JSON.parse(localStorage.getItem(`echo:solve:${id}`) || 'null') as { talks?: string[]; sales?: number[] } | null;
    if (!s) return { asked: 0, yes: 0, orders: 0, paid: 0, repeat: 0 };
    const talks = s.talks ?? [], sales = s.sales ?? [];
    return { asked: talks.length, yes: talks.filter((t) => t === 'yes').length, orders: sales.length, paid: sales.length, repeat: 0 };
  } catch { return { asked: 0, yes: 0, orders: 0, paid: 0, repeat: 0 }; }
}
