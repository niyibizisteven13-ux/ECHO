import type { Problem } from '@/brain/types';
import { loadTeam, saveTeam, loadMyProfile } from './data';
import { approve, teamPlan } from './plan';
import type { Assignment, AssignStatus, Contributor, TeamPlan } from './types';

export interface WorkItem { postId: string; project: string; area?: string; a: Assignment; sample: boolean }
interface P extends Problem { id: string; sample?: boolean; origin?: string }

/** Teams a solver saved on this device, plus example teams for the sample problems so the board is never empty. */
export function boardTeams(problems: P[]): Array<{ p: P; team: TeamPlan; sample: boolean }> {
  const out: Array<{ p: P; team: TeamPlan; sample: boolean }> = [];
  for (const p of problems) {
    const saved = loadTeam(p.id);
    if (saved && saved.mode === 'team') { out.push({ p, team: saved, sample: !!p.sample }); continue; }
    if (p.sample && p.origin !== 'update' && p.origin !== 'organization') {
      const t = approve(teamPlan(p, 'team'));
      // Stable ids so a sample assignment can be accepted and found again.
      t.assignments = t.assignments.map((a, i) => ({ ...a, id: `s-${p.id}-${i}` }));
      out.push({ p, team: t, sample: true });
    }
  }
  return out;
}

export function allWork(problems: P[]): WorkItem[] {
  return boardTeams(problems).flatMap(({ p, team, sample }) => team.approved ? team.assignments.filter((a) => a.status !== 'draft').map((a) => ({ postId: p.id, project: p.title, area: p.area, a, sample })) : []);
}

/** Change one assignment. A sample team becomes a saved team the first time someone acts on it. */
export function updateAssignment(p: P, aid: string, patch: Partial<Assignment>) {
  const base = loadTeam(p.id) ?? (() => { const t = approve(teamPlan(p, 'team')); t.assignments = t.assignments.map((a, i) => ({ ...a, id: `s-${p.id}-${i}` })); return t; })();
  saveTeam(p.id, { ...base, assignments: base.assignments.map((a) => (a.id === aid ? { ...a, ...patch } : a)) });
}

export const ME = 'me';
export const mine = (w: WorkItem) => w.a.contributorId === ME;

/** Open work this person could take: matching role, nobody assigned. Invitations to them come first. */
export function boardFor(items: WorkItem[], profile: Contributor | null): WorkItem[] {
  return items
    .filter((w) => (w.a.status === 'open' || (w.a.status === 'invited' && mine(w))) && (!profile || profile.roles.includes(w.a.role)))
    .sort((x, y) => Number(mine(y)) - Number(mine(x)));
}

export const STAGES: Array<{ key: AssignStatus; label: string }> = [
  { key: 'invited', label: 'Invited' }, { key: 'accepted', label: 'In progress' }, { key: 'submitted', label: 'Submitted' }, { key: 'done', label: 'Done' },
];

export function stats(items: WorkItem[]) {
  const m = items.filter(mine);
  return { done: m.filter((w) => w.a.status === 'done').length, active: m.filter((w) => w.a.status === 'accepted' || w.a.status === 'submitted').length, hours: m.filter((w) => w.a.status === 'done').reduce((s, w) => s + w.a.hours, 0) };
}

/** Verification steps. Documents are reviewed by a person at Echo; the badge cannot be set by the contributor. */
export type Review = 'none' | 'requested';
export function verificationSteps(c: Contributor | null, review: Review) {
  return [
    { label: 'Profile created', done: !!c },
    { label: 'Documents sent for review', done: review === 'requested' || !!c?.verified },
    { label: 'Reviewed by a person at Tornship', done: !!c?.verified },
    { label: 'Blue tick', done: !!c?.verified },
  ];
}
export const myProfile = () => loadMyProfile();
