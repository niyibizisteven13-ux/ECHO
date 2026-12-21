import { describe, expect, it } from 'vitest';
import { planActions } from '@/automation/rules';
import { render } from '@/automation/templates';
import { parseContact, maskContact } from '@/lib/contact';
import { helpEvents } from '../events';
import { checkText, confirm, decline, deliver, markPaid, newRequest, nextUp, refund, say, setPrice, type HelpRequest } from '../flow';
import { FEE_RATE, priceError, split, suggestPrice } from '../money';
import { cleanReply, parseReplyTo, replyAddress, routeWhatsApp } from '../relay';

const T0 = Date.UTC(2026, 11, 19, 9, 0); // 11:00 Kigali
const helper = { id: 'c-1', name: 'Aline M.', verified: true };
const start = (): HelpRequest => {
  const s = newRequest({ postId: 'p1', title: 'Moto fuel is too expensive', helper, ask: 'Find me 3 cheaper fuel suppliers in Huye' }, T0);
  if (!s.ok) throw new Error(s.message);
  return s.req;
};
const ok = (s: ReturnType<typeof setPrice>) => { if (!s.ok) throw new Error(s.message); return s.req; };

describe('money', () => {
  it('fee plus payout is always the price', () => {
    for (const p of [500, 999, 5000, 12345, 500000]) { const s = split(p); expect(s.fee + s.payout).toBe(p); expect(s.fee).toBe(Math.round(p * FEE_RATE)); }
  });
  it('rejects prices out of range or with cents', () => {
    expect(priceError(499)).toMatch(/At least/);
    expect(priceError(500001)).toMatch(/At most/);
    expect(priceError(1000.5)).toMatch(/Whole/);
    expect(priceError(5000)).toBeNull();
  });
  it('suggests a price', () => expect(suggestPrice('short ask here')).toBe(5000));
});

describe('flow', () => {
  it('goes asked -> priced -> paid -> delivered -> done', () => {
    let r = start();
    expect(r.status).toBe('asked'); expect(nextUp(r)).toBe('helper'); expect(r.practice).toBe(true);
    r = ok(setPrice(r, 5000, T0 + 1)); expect(r).toMatchObject({ status: 'priced', price: 5000, fee: 500, payout: 4500 }); expect(nextUp(r)).toBe('solver');
    r = ok(markPaid(r, 'ref-1', true, T0 + 2)); expect(r.status).toBe('paid');
    r = ok(deliver(r, 'Here is the list', T0 + 3)); expect(r.status).toBe('delivered'); expect(r.msgs.at(-1)?.from).toBe('helper');
    r = ok(confirm(r, T0 + 4)); expect(r.status).toBe('done'); expect(nextUp(r)).toBeNull();
  });
  it('blocks steps out of order', () => {
    const r = start();
    expect(markPaid(r, 'x', true, T0).ok).toBe(false);
    expect(deliver(r, '', T0).ok).toBe(false);
    expect(confirm(r, T0).ok).toBe(false);
    const p = ok(setPrice(r, 5000, T0));
    expect(setPrice(p, 6000, T0).ok).toBe(false);
    expect(markPaid(p, '', true, T0).ok).toBe(false);
  });
  it('cancel only before paying; refund only after', () => {
    const p = ok(setPrice(start(), 5000, T0));
    expect(decline(p, T0).ok).toBe(true);
    expect(refund(p, T0).ok).toBe(false);
    const paid = ok(markPaid(p, 'r', true, T0));
    expect(decline(paid, T0).ok).toBe(false);
    expect(ok(refund(paid, T0)).status).toBe('refunded');
  });
  it('chat blocks phone numbers, emails and http links, and closes when done', () => {
    expect(checkText('call me on 078 123 4567')).toMatch(/phone/);
    expect(checkText('mail me a@b.com')).toMatch(/email/i);
    expect(checkText('see http://x.com')).toMatch(/https/);
    expect(checkText('see https://x.com')).toBeNull();
    const r = start();
    expect(say(r, 'helper', 'Which area of Huye?', T0).ok).toBe(true);
    expect(newRequest({ postId: 'p', title: 't', helper, ask: 'hi' }, T0).ok).toBe(false);
    const done = { ...r, status: 'done' as const };
    expect(say(done, 'solver', 'thanks', T0).ok).toBe(false);
  });
});

describe('bot messages', () => {
  it('each step tells the right person', () => {
    const a = start();
    const e1 = helpEvents(null, a, T0);
    expect(e1.map((e) => [e.type, e.payload?.to])).toEqual([['help.asked', 'helper']]);
    const b = ok(setPrice(a, 5000, T0));
    expect(helpEvents(a, b, T0).map((e) => [e.type, e.payload?.to])).toEqual([['help.priced', 'solver']]);
    const c = ok(say(b, 'helper', 'Which area?', T0));
    expect(helpEvents(b, c, T0).map((e) => [e.type, e.payload?.to, e.payload?.text])).toEqual([['help.message', 'solver', 'Which area?']]);
    const d = ok(markPaid(c, 'r', true, T0));
    expect(helpEvents(c, d, T0)[0]).toMatchObject({ type: 'help.paid', payload: { to: 'helper', payout: 'RWF 4,500' } });
  });
  it('help messages are never nudges, keep quiet hours and STOP', () => {
    const night = Date.UTC(2026, 11, 19, 20, 0); // 22:00 Kigali
    const contact = { id: 'x', optedOut: false, lastNudgeAt: night - 1000, lastInboundAt: night - 1000, channels: { whatsapp: { to: 'enc', optedIn: true } } };
    const acts = planActions({ type: 'help.message', postId: 'p', at: night, payload: { from: 'Aline', text: 'hi' } }, contact, night);
    const wa = acts.find((a) => a.channel === 'whatsapp')!;
    expect(wa.nudge).toBe(false);
    expect(new Date(wa.sendAt).getUTCHours() + 2).toBe(7);
    expect(planActions({ type: 'help.message', postId: 'p', at: night }, { ...contact, optedOut: true }, night).filter((a) => a.channel !== 'inapp')).toHaveLength(0);
    expect(render('help_relay', { from: 'Aline', text: 'hi' })).toContain('Reply here to answer.');
  });
});

describe('relay', () => {
  it('reply addresses round-trip', () => {
    expect(parseReplyTo('Tornship <' + replyAddress('h-abc123', 'echo.rw') + '>')).toBe('h-abc123');
    expect(parseReplyTo('someone@echo.rw')).toBeNull();
  });
  it('keeps only the new words of an email reply', () => {
    expect(cleanReply('Yes, Tuesday works.\n\nOn Mon, 1 Dec 2026, Tornship wrote:\n> old text')).toBe('Yes, Tuesday works.');
    expect(cleanReply('ok\n> quoted\nthanks')).toBe('ok\nthanks');
  });
  it('routes WhatsApp: STOP, open chat, or new problem', () => {
    expect(routeWhatsApp('STOP', 'h-1')).toEqual({ kind: 'stop' });
    expect(routeWhatsApp('Tuesday works', 'h-1')).toEqual({ kind: 'help', requestId: 'h-1' });
    expect(routeWhatsApp('Water is cut in Gikondo', null)).toEqual({ kind: 'problem' });
  });
});

describe('contact', () => {
  it('reads Rwanda numbers and emails', () => {
    expect(parseContact('078 123 4567')).toEqual({ ok: true, kind: 'whatsapp', value: '+250781234567' });
    expect(parseContact('+250 72 123 4567')).toMatchObject({ ok: true, value: '+250721234567' });
    expect(parseContact('250731234567')).toMatchObject({ ok: true });
    expect(parseContact('0751234567').ok).toBe(false);
    expect(parseContact('A@Mail.com')).toEqual({ ok: true, kind: 'email', value: 'a@mail.com' });
    expect(parseContact('nope@').ok).toBe(false);
  });
  it('masks for the owner', () => {
    expect(maskContact({ kind: 'whatsapp', value: '+250781234567' })).toBe('+25078• ••• •67');
    expect(maskContact({ kind: 'email', value: 'aline@mail.com' })).toBe('a•••@mail.com');
  });
});
