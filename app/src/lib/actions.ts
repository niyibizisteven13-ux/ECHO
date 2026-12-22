import type { Role } from '@/accounts/types';
import { businessKind } from '@/brain/kind';
import type { StoredProblem } from './problems';

/**
 * The main button on a post says what fits this post, not always "Solve".
 * A broken water pipe is reported to the office in charge, a pitch is invested in,
 * a problem people would pay to fix is started as a business, and the rest is acted on together.
 * The first action is the green button on the card; the rest sit in its "More ways" sheet.
 */
export type ActionId = 'act' | 'start' | 'report' | 'invest' | 'respond' | 'join' | 'follow';

export interface PostAction {
  id: ActionId;
  /** One word on the button. */
  label: string;
  /** Icon name from ui/Icon.tsx. */
  icon: 'bolt' | 'rocket' | 'building' | 'handshake' | 'check' | 'users' | 'bell';
  /** One line under the label in the More ways sheet. */
  hint: string;
}

export const ACTIONS: Record<ActionId, PostAction> = {
  act: { id: 'act', label: 'Act', icon: 'bolt', hint: 'Fix it with people near you. Oasis plans each step.' },
  start: { id: 'start', label: 'Start', icon: 'rocket', hint: 'People would pay for a fix. Test it and make the first sale.' },
  report: { id: 'report', label: 'Report', icon: 'building', hint: 'Send a short, formal letter to the office in charge.' },
  invest: { id: 'invest', label: 'Invest', icon: 'handshake', hint: 'Offer money, skills, tools or mentoring to this idea.' },
  respond: { id: 'respond', label: 'Respond', icon: 'check', hint: 'Tell people your office is on it.' },
  join: { id: 'join', label: 'Join', icon: 'users', hint: 'Take part in this challenge with a tested idea.' },
  follow: { id: 'follow', label: 'Follow', icon: 'bell', hint: 'Save it and see each step as it moves.' },
};

/**
 * What the person posting wants, asked once on the Share step. It puts their choice first on the card,
 * so readers see the way the poster asked for. Empty: Oasis picks from the words, as before.
 */
export type Goal = 'act' | 'start' | 'invest' | 'report';
export const GOALS: readonly Goal[] = ['act', 'start', 'invest', 'report'];
export const isGoal = (g: unknown): g is Goal => typeof g === 'string' && (GOALS as readonly string[]).includes(g);

/** The longest own choice: it has to fit on the post's button. */
export const GOAL_TEXT_MAX = 16;
/**
 * The poster's own choice from "+" (for example "Volunteer", "Find a mentor"): one or two words of letters,
 * so no number, link or email can ride on the button. It works like Act (opens the plan) with the poster's word.
 */
export function cleanGoalText(raw: string | undefined): string | null {
  const t = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (t.length < 2 || t.length > GOAL_TEXT_MAX || t.split(' ').length > 2) return null;
  if (!/^[\p{L}][\p{L}' -]*$/u.test(t)) return null;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Words that mark a problem as a public service: someone in government is responsible for it. */
const PUBLIC = /\b(water|tap|pipe|borehole|toilet|sanitation|drain|drainage|flood|road|street|bridge|pothole|street ?light|electricity|power cut|blackout|grid|school|clinic|health cent(er|re)|hospital|garbage|waste|security|public)\b/i;

/** True when an office (sector, district or a public company) is in charge of the problem. */
export function isPublicIssue(p: Pick<StoredProblem, 'title' | 'body' | 'category' | 'pitch'> & { goal?: Goal }): boolean {
  if (p.pitch) return false;
  if (p.goal === 'report') return true;
  if (p.category === 'water') return true;
  return PUBLIC.test(`${p.title} ${p.body ?? ''}`);
}

/** True when people would pay for a fix, so the way forward is a small business. */
export function isBusiness(p: StoredProblem): boolean {
  if ((p.evidence?.wouldPay ?? 0) > 0 && !isPublicIssue(p)) return true;
  return !isPublicIssue(p) && businessKind(p) !== 'community' && ['food', 'money', 'work', 'education', 'transport'].includes(p.category ?? '');
}

/**
 * The ways to act on a post, best first. `roles` are the viewer's roles:
 * a leader or organization responds to a public issue instead of reporting it.
 */
export function actionsFor(p: StoredProblem, roles: readonly Role[] = []): PostAction[] {
  const office = roles.includes('leader') || roles.includes('organization');
  const ids: ActionId[] = [];
  if (p.pitch) ids.push('invest', 'start');
  else if (p.origin === 'update') ids.push('follow');
  else if (p.origin === 'organization') ids.push('join', 'act');
  else if (isPublicIssue(p)) ids.push(...(office ? ['respond', 'act', 'report'] as const : ['report', 'act'] as const));
  else if (isBusiness(p)) ids.push('start', 'act');
  else ids.push('act', 'start');
  // The poster's own choice goes first (an office still sees Respond first on a public problem).
  const g = isGoal(p.goal) && (p.goal !== 'invest' || p.pitch) ? p.goal : null;
  if (g && !ids.includes('follow') && !ids.includes('join')) {
    const rest = ids.filter((x) => x !== g);
    if (rest[0] === 'respond') rest.splice(1, 0, g); else rest.unshift(g);
    const own = g === 'act' ? cleanGoalText(p.goalText) : null;
    return rest.map((id) => (id === 'act' && own ? { ...ACTIONS.act, label: own } : ACTIONS[id]));
  }
  return ids.map((id) => ACTIONS[id]);
}

export const primaryAction = (p: StoredProblem, roles: readonly Role[] = []) => actionsFor(p, roles)[0];
