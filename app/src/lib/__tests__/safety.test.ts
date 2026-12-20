import { beforeEach, describe, expect, it } from 'vitest';
import { autoCheck, hideReported, loadReports, recordLine, report, reportedIds, undoReport } from '@/lib/safety';
import { checkComment } from '@/lib/comments';

const mem = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); },
  removeItem: (k: string) => { mem.delete(k); }, clear: () => mem.clear(),
} });

describe('automatic checks', () => {
  it('stops clear scams, short links and http', () => {
    expect(autoCheck('Send me the money first and I deliver').ok).toBe(false);
    expect(autoCheck('Double your money in a week').ok).toBe(false);
    expect(autoCheck('Pay a registration fee to get the job').ok).toBe(false);
    expect(autoCheck('see bit.ly/abc').ok).toBe(false);
    expect(autoCheck('see http://example.org').ok).toBe(false);
    expect(autoCheck('Water pump broke in Huye, who can fix it? https://example.org').ok).toBe(true);
    expect(checkComment('Guaranteed profit, join now').ok).toBe(false);
  });
});

describe('reports', () => {
  beforeEach(() => mem.clear());
  const post = { id: 'p2', at: 2000 };
  it('one per post, hidden from my feed, undo brings it back', () => {
    expect(report(post, 'spam').ok).toBe(true);
    expect(report(post, 'scam')).toEqual({ ok: false, message: 'You already reported this.' });
    expect(reportedIds().has('p2')).toBe(false);
    hideReported('p2');
    expect(reportedIds().has('p2')).toBe(true);
    undoReport('p2');
    expect(loadReports()).toEqual([]);
  });
  it('"copied my idea" needs my older post', () => {
    expect(report(post, 'copied_idea').ok).toBe(false);
    expect(report(post, 'copied_idea', { id: 'p3', at: 3000 }).ok).toBe(false);
    expect(report(post, 'copied_idea', { id: 'p1', at: 1000 }).ok).toBe(true);
    expect(loadReports()[0]).toMatchObject({ why: 'copied_idea', original: 'p1' });
  });
  it('the dated record uses Kigali time', () => {
    expect(recordLine(Date.UTC(2026, 11, 20, 8, 30))).toContain('10:30');
  });
});
