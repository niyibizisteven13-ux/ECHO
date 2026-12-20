import { describe, expect, it } from 'vitest';
import { actionsFor, isPublicIssue, primaryAction } from '../actions';
import { buildLetter, letterProblem, officesFor, OFFICES } from '../officials';
import { SEEDS, type StoredProblem } from '../problems';
import { emptyEvidence } from '@/evidence/types';

const seed = (id: string) => SEEDS.find((s) => s.id === id)!;
const post = (o: Partial<StoredProblem>): StoredProblem => ({ id: 'x', at: 1, title: 'A problem', body: '', ...o });

describe('the main button fits the post', () => {
  it('reports a public service problem to the office in charge', () => {
    expect(primaryAction(seed('seed-water')).id).toBe('report');
    expect(isPublicIssue(post({ title: 'The road to the market floods every rain', category: 'transport' }))).toBe(true);
  });
  it('lets a leader respond instead of report', () => {
    expect(primaryAction(seed('seed-water'), ['leader']).id).toBe('respond');
    expect(actionsFor(seed('seed-water'), ['leader']).map((a) => a.id)).toContain('report');
  });
  it('invests in a pitch, starts a paid problem, joins a challenge, follows an update', () => {
    expect(primaryAction(seed('seed-pitch')).id).toBe('invest');
    expect(primaryAction(seed('seed-print')).id).toBe('start');
    expect(primaryAction(seed('seed-foodloss')).id).toBe('join');
    expect(primaryAction(seed('seed-update')).id).toBe('follow');
  });
  it('never says Solve, and every label is one word', () => {
    for (const s of SEEDS) for (const a of actionsFor(s, ['leader'])) {
      expect(a.label).not.toBe('Solve');
      expect(a.label.split(' ')).toHaveLength(1);
    }
  });
});

describe('report letter', () => {
  it('sends water to WASAC first, keeps the sector office and MINALOC as next steps', () => {
    const ids = officesFor(seed('seed-water')).map((o) => o.id);
    expect(ids[0]).toBe('wasac');
    expect(ids).toEqual(expect.arrayContaining(['sector', 'district', 'minaloc']));
  });
  it('links only to https', () => {
    for (const o of Object.values(OFFICES)) if (o.url) expect(o.url.startsWith('https://')).toBe(true);
  });
  it('uses only facts the post has', () => {
    const l = buildLetter(post({ title: 'No street light on our road', area: 'Remera' }), OFFICES.reg, emptyEvidence(), '', '1 January 2027');
    expect(l.body).toContain('To: Rwanda Energy Group (REG)');
    expect(l.body).toContain('Residents of Remera');
    expect(l.body).not.toMatch(/people have confirmed|What we know/);
  });
  it('refuses phone numbers and emails', () => {
    expect(letterProblem('Call 0788 123 456')).not.toBe('');
    expect(letterProblem('write to me@example.com')).not.toBe('');
    expect(letterProblem('Dear Sir or Madam')).toBe('');
  });
});
