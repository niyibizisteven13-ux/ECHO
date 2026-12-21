import type { Problem } from '@/brain/types';
import { problemModel } from '@/brain/model';
import type { Assignment, Availability, Contributor, RoleId, TeamPlan } from './types';

interface Tpl { role: RoleId; title: string; task: (p: Problem, who: string) => string; deliverable: string; days: number; hours: number }

const T: Record<RoleId, Tpl> = {
  researcher: { role: 'researcher', title: 'Customer research', task: (_p, who) => `Find where ${who.toLowerCase()} are and what they do today about this problem`, deliverable: 'One page: who, where, what they do now', days: 4, hours: 4 },
  interviewer: { role: 'interviewer', title: 'Five interviews', task: (_p, who) => `Interview five of the ${who.toLowerCase()} who have this problem`, deliverable: 'Five short interviews using Tornship questions', days: 5, hours: 6 },
  business: { role: 'business', title: 'Price and cost check', task: () => 'Check what customers pay today and what it costs to serve them', deliverable: 'A price, a cost and a one-line verdict', days: 5, hours: 3 },
  sector: { role: 'sector', title: 'Sector review', task: (p) => `Say what already exists for "${p.title.slice(0, 60)}" and what is missing`, deliverable: 'List of existing options and gaps', days: 4, hours: 3 },
  designer: { role: 'designer', title: 'Name and look', task: () => 'Make a simple name, logo and one order screen', deliverable: 'Logo and one screen as images', days: 5, hours: 5 },
  developer: { role: 'developer', title: 'First version', task: () => 'Build a one-page order page that opens WhatsApp', deliverable: 'A working page', days: 7, hours: 8 },
  marketer: { role: 'marketer', title: 'Test messages', task: () => 'Write the problem and solution messages for WhatsApp and one social post', deliverable: 'Three short messages', days: 3, hours: 2 },
  sales: { role: 'sales', title: 'First customers', task: () => 'Find ten people who might test the service this week', deliverable: 'Ten names (first names only) and their answers', days: 5, hours: 5 },
  accountant: { role: 'accountant', title: 'Sales sheet', task: () => 'Set up a simple sheet for sales, costs and what is left', deliverable: 'A sheet the solver can fill daily', days: 3, hours: 2 },
  supplier: { role: 'supplier', title: 'Supplier search', task: () => 'Find two suppliers or delivery options and their terms', deliverable: 'Two options with price and delay', days: 5, hours: 4 },
};

/** Which roles a problem needs. Rule based, so it is easy to read and test. Oasis can refine it later. */
export function rolesFor(p: Problem): RoleId[] {
  const m = problemModel(p);
  const base: RoleId[] = ['researcher', 'interviewer'];
  if (m.mode === 'community') return [...base, 'sector', 'marketer'];
  const digital = m.way === 'Give information' || m.way === 'Connect people';
  const supply = m.way === 'Bring it closer';
  return [...base, 'business', digital ? 'developer' : supply ? 'supplier' : 'sales', 'marketer', 'designer'].slice(0, 6) as RoleId[];
}

let n = 0;
const uid = () => 'a' + Date.now().toString(36) + (n++).toString(36);

/** Build the plan Oasis proposes. Nothing is sent until the solver approves it. */
export function teamPlan(p: Problem, mode: 'alone' | 'team'): TeamPlan {
  if (mode === 'alone') return { mode, approved: true, weeks: 2, assignments: [] };
  const who = problemModel(p).who;
  const assignments: Assignment[] = rolesFor(p).map((r) => ({
    id: uid(), role: r, title: T[r].title, task: T[r].task(p, who), deliverable: T[r].deliverable,
    deadlineDays: T[r].days, hours: T[r].hours, status: 'draft', unpaid: true,
  }));
  const weeks = Math.max(1, Math.ceil(Math.max(...assignments.map((a) => a.deadlineDays)) / 5) + 1);
  return { mode, approved: false, weeks, assignments };
}

export const totalHours = (t: TeamPlan) => t.assignments.reduce((s, a) => s + a.hours, 0);

/** Approve the plan: assignments open for invitations. */
export const approve = (t: TeamPlan): TeamPlan => ({ ...t, approved: true, assignments: t.assignments.map((a) => (a.status === 'draft' ? { ...a, status: 'open' } : a)) });

/** Invite one contributor. Only allowed after approval, and only for matching roles. */
export function invite(t: TeamPlan, assignmentId: string, c: Contributor): TeamPlan {
  if (!t.approved) return t;
  return { ...t, assignments: t.assignments.map((a) => (a.id === assignmentId && a.status === 'open' && c.roles.includes(a.role) ? { ...a, status: 'invited', contributorId: c.id } : a)) };
}

const AV: Record<Availability, number> = { now: 3, 'this-week': 2, later: 0 };

/** Rank contributors for one role. Verified, local, available people come first. */
export function match(role: RoleId, area: string | undefined, list: Contributor[], skillHint = ''): Contributor[] {
  const hint = skillHint.toLowerCase();
  return list
    .filter((c) => c.roles.includes(role))
    .map((c) => ({ c, s: (c.verified ? 4 : 0) + AV[c.availability] + (area && c.location.toLowerCase().includes(area.toLowerCase()) ? 3 : 0) + Math.min(3, c.outcomes) + (hint && c.skills.some((k) => hint.includes(k.toLowerCase())) ? 2 : 0) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}

export const progressOf = (t: TeamPlan) => (t.assignments.length ? Math.round((100 * t.assignments.filter((a) => a.status === 'done').length) / t.assignments.length) : 0);
