import { describe, expect, it } from 'vitest';
import { botAnswer } from '@/brain/agent/bot';
import { send } from '../channels';
import { unsubToken, validUnsub } from '../crypto';
import { planActions } from '../rules';
import { unsubLink } from '../runtime';
import { MemoryStore, processDue } from '../store';
import type { Contact } from '../types';

const DAY = Date.UTC(2026, 11, 20, 9, 0); // 11:00 in Kigali
const NIGHT = Date.UTC(2026, 11, 20, 19, 0); // 21:00 in Kigali

describe('Oasis in WhatsApp and email', () => {
  it('counts "3 said yes" and links back to Tornship over https', async () => {
    const t = await botAnswer('3 said yes and 1 no', null, null, 'https://echo.rw');
    expect(t).toMatch(/Got it: 3 yes, 1 no/);
    expect(t).toContain('https://echo.rw/solve');
    expect(t).toMatch(/can be wrong/);
  });
  it('answers questions with the same agent and never links to http', async () => {
    const t = await botAnswer('How do I post a problem?', null, null, 'http://echo.rw');
    expect(t).toMatch(/Post/);
    expect(t).not.toMatch(/http:\/\//);
  });
  it('refuses phone numbers', async () => {
    expect(await botAnswer('call me 0781234567', null, null)).toMatch(/Remove the phone number/);
  });
  it('replies on the channel the person used, never at night, never as a nudge', () => {
    const c: Contact = { id: 'c1', channels: { whatsapp: { to: 'x', optedIn: true } }, optedOut: false, lastInboundAt: NIGHT };
    const a = planActions({ type: 'oasis.reply', postId: 'c1', at: NIGHT, payload: { text: 'hi' } }, c, NIGHT);
    expect(a.map((x) => x.channel)).toEqual(['whatsapp']);
    expect(a[0].nudge).toBe(false);
    expect(a[0].sendAt).toBeGreaterThan(NIGHT);
  });
});

describe('email unsubscribe', () => {
  it('signs the link for one contact only', () => {
    const t = unsubToken('a'.repeat(32), 'salt');
    expect(validUnsub('a'.repeat(32), t, 'salt')).toBe(true);
    expect(validUnsub('b'.repeat(32), t, 'salt')).toBe(false);
    expect(unsubLink('a'.repeat(32), { NEXT_PUBLIC_MAIN_URL: 'https://echo.rw/', PHONE_SALT: 'salt' })).toBe(`https://echo.rw/api/unsubscribe?c=${'a'.repeat(32)}&t=${t}`);
    expect(unsubLink('a'.repeat(32), { NEXT_PUBLIC_MAIN_URL: 'http://echo.rw', PHONE_SALT: 'salt' })).toBeUndefined();
  });
  it('puts the link in the email and in the List-Unsubscribe header', async () => {
    let body: Record<string, unknown> = {};
    const fetcher = (async (_u: string, i: RequestInit) => { body = JSON.parse(String(i.body)); return new Response('{}'); }) as unknown as typeof fetch;
    const r = await send({ channel: 'email', template: 'oasis_reply', vars: { text: 'Hello' }, sendAt: DAY, nudge: false, postId: 'p' }, 'a@b.rw', { RESEND_API_KEY: 'k', EMAIL_FROM: 'oasis@echo.rw' }, fetcher, 'https://echo.rw/api/unsubscribe?c=x&t=y');
    expect(r.ok && !r.dryRun).toBe(true);
    expect(String(body.text)).toContain('unsubscribe: https://echo.rw/api/unsubscribe');
    expect((body.headers as Record<string, string>)['List-Unsubscribe']).toBe('<https://echo.rw/api/unsubscribe?c=x&t=y>');
  });
});

describe('the queue holds messages through quiet hours', () => {
  it('reschedules instead of sending at night', async () => {
    const s = new MemoryStore();
    await s.saveContact({ id: 'c1', channels: { whatsapp: { to: 'x', optedIn: true } }, optedOut: false, lastInboundAt: NIGHT });
    await s.enqueue({ channel: 'whatsapp', template: 'oasis_reply', vars: { text: 'hi' }, sendAt: NIGHT, nudge: false, postId: 'c1' }, 'c1');
    let sent = 0;
    const r = await processDue(s, async () => { sent++; return { ok: true, dryRun: true }; }, NIGHT);
    expect(r.held).toBe(1);
    expect(sent).toBe(0);
    expect((await s.due(NIGHT))).toHaveLength(0);
  });
});
