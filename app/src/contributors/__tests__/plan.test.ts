import { describe, expect, it } from 'vitest';
import { approve, invite, match, progressOf, rolesFor, teamPlan, totalHours } from '../plan';
import { SAMPLE_CONTRIBUTORS } from '../data';

const print = { title: 'Students cannot find affordable printing near campus', area: 'Huye', category: 'education' };
const water = { title: 'No clean water near our street', area: 'Gikondo', category: 'water' };

describe('team plan', () => {
  it('picks roles that fit the problem', () => {
    expect(rolesFor(water)).toContain('sector');
    expect(rolesFor(water)).not.toContain('developer');
    expect(rolesFor(print).length).toBeGreaterThanOrEqual(4);
    expect(rolesFor(print)).toContain('researcher');
  });
  it('starts as a draft, unpaid, and needs approval', () => {
    const t = teamPlan(print, 'team');
    expect(t.approved).toBe(false);
    expect(t.assignments.every((a) => a.status === 'draft' && a.unpaid)).toBe(true);
    expect(totalHours(t)).toBeGreaterThan(5);
    expect(t.weeks).toBeGreaterThanOrEqual(1);
  });
  it('working alone needs no team', () => {
    const t = teamPlan(print, 'alone');
    expect(t.assignments).toHaveLength(0);
    expect(t.approved).toBe(true);
  });
  it('invitations only work after approval and only for matching roles', () => {
    const t = teamPlan(print, 'team');
    const a = t.assignments[0];
    const rightPerson = SAMPLE_CONTRIBUTORS.find((c) => c.roles.includes(a.role))!;
    expect(invite(t, a.id, rightPerson)).toBe(t);
    const ok = approve(t);
    expect(ok.assignments.every((x) => x.status === 'open')).toBe(true);
    expect(invite(ok, a.id, rightPerson).assignments[0].status).toBe('invited');
    const wrong = SAMPLE_CONTRIBUTORS.find((c) => !c.roles.includes(a.role))!;
    expect(invite(ok, a.id, wrong).assignments[0].status).toBe('open');
  });
  it('ranks verified, local, available people first', () => {
    const r = match('researcher', 'Huye', SAMPLE_CONTRIBUTORS);
    expect(r[0].id).toBe('c-1');
    expect(r.every((c) => c.roles.includes('researcher'))).toBe(true);
  });
  it('reports progress', () => {
    const t = approve(teamPlan(print, 'team'));
    expect(progressOf(t)).toBe(0);
    expect(progressOf({ ...t, assignments: t.assignments.map((a) => ({ ...a, status: 'done' as const })) })).toBe(100);
  });
});
