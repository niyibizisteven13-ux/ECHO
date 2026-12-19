import { describe, expect, it } from 'vitest';
import { initState, acceptKit, type SolveState } from '@/solve/engine';
import { answer, type AnswerId } from '@/solve/one';
import { kigaliHour } from '../policy';
import { planMessages, postEvents, solveEvents, whenText } from '../outbox';
import { kitFallback, problemModel } from '@/brain/model';
import type { Problem } from '@/brain/types';

const P: Problem = { title: 'Tomatoes spoil before sunset', body: 'At our market.', area: 'Huye', category: 'food' };
// 10:00 Kigali on a weekday.
const NOON = Date.UTC(2026, 11, 16, 8, 0);
const NIGHT = Date.UTC(2026, 11, 16, 20, 30); // 22:30 Kigali

describe('outbox: what Oasis would send', () => {
  it('a new post plans the plan-ready WhatsApp now, with the STOP line', () => {
    const m = planMessages(postEvents('p1', P, NOON), P.title, NOON);
    const wa = m.find((x) => x.channel === 'whatsapp')!;
    expect(wa.template).toBe('plan_ready');
    expect(wa.sendAt).toBe(NOON);
    expect(wa.text.endsWith('Reply STOP to end.')).toBe(true);
    expect(wa.template24h).toBe(true);
  });
  it('never at night: a 22:30 post waits until 07:00', () => {
    const wa = planMessages(postEvents('p1', P, NIGHT), P.title, NIGHT).find((x) => x.channel === 'whatsapp')!;
    expect(kigaliHour(wa.sendAt)).toBe(7);
    expect(whenText(wa.sendAt, NIGHT)).toBe('tomorrow 07:00');
  });
  it('at most one nudge a day', () => {
    const ev = [{ type: 'test.noreplies' as const, postId: 'p1', at: NOON, payload: { say: 'hi' } }];
    expect(planMessages(ev, 't', NOON).some((m) => m.channel === 'whatsapp')).toBe(true);
    expect(planMessages(ev, 't', NOON, NOON - 3_600_000).some((m) => m.channel === 'whatsapp')).toBe(false);
  });
  it('turns Solve taps into events: plan accepted, then 3 yes is a go', () => {
    const a = initState(P);
    const b = acceptKit(a, kitFallback(P, problemModel(P)));
    expect(solveEvents('p1', P, a, b, NOON).map((e) => e.type)).toEqual(['plan.accepted']);
    let s: SolveState = b;
    const evs: string[] = [];
    for (const t of ['yes', 'yes', 'yes'] as AnswerId[]) { const n = answer(s, t); evs.push(...solveEvents('p1', P, s, n, NOON).map((e) => e.type)); s = n; }
    expect(evs).toContain('test.go');
  });
  it('a mentor handoff goes by email only', () => {
    const m = planMessages([{ type: 'stuck', postId: 'p1', at: NOON, payload: { title: 'x', who: 'y', yes: 1, total: 5, fix: 'z', stuck: 'w' } }], 't', NOON);
    expect(m.map((x) => x.channel)).toEqual(['email']);
    expect(m[0].text).toContain('Mentor request');
  });
});
