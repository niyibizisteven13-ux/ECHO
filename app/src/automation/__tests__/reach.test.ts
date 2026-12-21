import { describe, expect, it } from 'vitest';
import { kigaliHour } from '../policy';
import { planMessages } from '../outbox';
import { investEvents, metooEvents, planned } from '../reach';
import { shouldClose } from '@/ui/swipe';

const NOON = Date.UTC(2026, 11, 16, 8, 0); // 10:00 Kigali
const EVENING = Date.UTC(2026, 11, 16, 17, 0); // 19:00 Kigali

describe('Tornship bot reaches out, never the person', () => {
  it('Me too: the bot asks how it affects them, 2 hours later, with STOP', () => {
    const m = planMessages(metooEvents('p1', 'Water cuts in Kicukiro', NOON), 'Water cuts', NOON);
    const wa = m.find((x) => x.channel === 'whatsapp')!;
    expect(wa.template).toBe('metoo_checkin');
    expect(wa.sendAt).toBe(NOON + 2 * 3_600_000);
    expect(wa.text).toContain('"Water cuts in Kicukiro"');
    expect(wa.text).toContain('Reply INVEST');
    expect(wa.text.endsWith('Reply STOP to end.')).toBe(true);
    expect(wa.nudge).toBe(true);
  });
  it('Me too late in the day waits for 07:00, never at night', () => {
    const wa = planMessages(metooEvents('p1', 'x', EVENING), 'x', EVENING).find((x) => x.channel === 'whatsapp')!;
    expect(kigaliHour(wa.sendAt)).toBe(7);
  });
  it('Me too follow-ups count toward one nudge a day', () => {
    const m = planMessages(metooEvents('p2', 'y', NOON), 'y', NOON, NOON - 3_600_000);
    expect(m.some((x) => x.channel === 'whatsapp')).toBe(false);
    expect(m.some((x) => x.channel === 'inapp')).toBe(true);
  });
  it('Invest: the bot tells the founder now and checks with the backer in 3 days', () => {
    const m = planMessages(investEvents('p3', 'Pitch: Solar dryer', 'Money, RWF 200,000', NOON), 'Solar dryer', NOON);
    const offer = m.find((x) => x.template === 'invest_offer' && x.channel === 'whatsapp')!;
    expect(offer.sendAt).toBe(NOON);
    expect(offer.text).toContain('"Solar dryer"');
    expect(offer.text).toContain('RWF 200,000');
    const check = m.find((x) => x.template === 'invest_check' && x.channel === 'inapp')!;
    expect(check.sendAt).toBe(NOON + 72 * 3_600_000);
  });
  it('a post is asked about once', () => {
    const box = planMessages(metooEvents('p1', 'x', NOON), 'x', NOON);
    expect(planned('p1', 'metoo_checkin', box)).toBe(true);
    expect(planned('p9', 'metoo_checkin', box)).toBe(false);
  });
});

describe('pull a sheet down to close', () => {
  it('a long pull or a quick flick closes; a small nudge does not', () => {
    expect(shouldClose(120, 400)).toBe(true);
    expect(shouldClose(40, 50)).toBe(true);
    expect(shouldClose(40, 400)).toBe(false);
    expect(shouldClose(10, 5)).toBe(false);
  });
});

import { lastAsk, quickReply } from '../replies';
import type { QueuedAction } from '../store';

const asked = (template: QueuedAction['template'], sendAt: number, extra: Partial<QueuedAction> = {}): QueuedAction => ({
  id: 1, channel: 'whatsapp', template, vars: { title: 'Water cuts' }, sendAt, nudge: true, postId: 'p1', contactId: 'c1', done: true, result: { ok: true, dryRun: false }, ...extra,
});

describe('short replies to the bot', () => {
  it('a number after a Me too question is thanked; INVEST gets the Invest link', () => {
    const a = asked('metoo_checkin', NOON);
    expect(quickReply('4', a)).toContain('4 of 5');
    expect(quickReply('Invest!', a, 'https://echo.rw')).toContain('https://echo.rw/invest/p1');
    expect(quickReply('how do I start?', a)).toBeNull();
  });
  it('YES / NO / HELP after the investor check; nothing without a question', () => {
    const a = asked('invest_check', NOON);
    expect(quickReply('yes', a)).toContain('in writing');
    expect(quickReply('NO', a, 'http://bad')).not.toContain('http://');
    expect(quickReply('4', null)).toBeNull();
  });
  it('only the same person, only sent messages, only for 3 days', () => {
    const list = [asked('metoo_checkin', NOON), asked('invest_check', NOON + 10, { contactId: 'c2' }), asked('invest_check', NOON + 20, { result: { ok: false, dryRun: false } })];
    expect(lastAsk(list, 'c1', NOON + 1000)?.template).toBe('metoo_checkin');
    expect(lastAsk(list, 'c1', NOON + 4 * 24 * 3_600_000)).toBeNull();
  });
});
