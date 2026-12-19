import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, hashPhone, validSignature } from '../crypto';
import { createHmac } from 'node:crypto';
import { canNudge, inQuietHours, isStop, kigaliHour, nextAllowed, within24h } from '../policy';
import { planActions } from '../rules';
import { render } from '../templates';
import { MemoryStore, handleEvent, processDue } from '../store';
import { send } from '../channels';
import type { Contact } from '../types';

// 2026-12-19 12:00 Kigali = 10:00 UTC
const noon = Date.UTC(2026, 11, 19, 10, 0, 0);
const night = Date.UTC(2026, 11, 19, 19, 30, 0); // 21:30 Kigali
const early = Date.UTC(2026, 11, 19, 3, 0, 0); // 05:00 Kigali
const contact = (over: Partial<Contact> = {}): Contact => ({ id: 'c1', optedOut: false, lastInboundAt: noon - 3_600_000, channels: { whatsapp: { to: '250788000000', optedIn: true }, email: { to: 'a@b.rw', optedIn: true } }, ...over });

describe('policy', () => {
  it('knows Kigali time and quiet hours', () => {
    expect(kigaliHour(noon)).toBe(12);
    expect(inQuietHours(noon)).toBe(false);
    expect(inQuietHours(night)).toBe(true);
    expect(inQuietHours(early)).toBe(true);
  });
  it('moves night sends to 07:00 Kigali', () => {
    expect(kigaliHour(nextAllowed(night))).toBe(7);
    expect(nextAllowed(night)).toBeGreaterThan(night);
    expect(kigaliHour(nextAllowed(early))).toBe(7);
    expect(nextAllowed(early)).toBeGreaterThan(early);
    expect(nextAllowed(noon)).toBe(noon);
  });
  it('limits nudges to one a day and tracks the 24-hour window', () => {
    expect(canNudge(noon - 3_600_000, noon)).toBe(false);
    expect(canNudge(noon - 25 * 3_600_000, noon)).toBe(true);
    expect(within24h(noon - 3_600_000, noon)).toBe(true);
    expect(within24h(noon - 30 * 3_600_000, noon)).toBe(false);
  });
  it('detects STOP in a few forms', () => {
    expect(isStop(' Stop. ')).toBe(true);
    expect(isStop('please stop by')).toBe(false);
  });
});

describe('rules', () => {
  it('sends the plan to opted-in channels only', () => {
    const a = planActions({ type: 'problem.sent', postId: 'p', at: noon }, contact(), noon);
    expect(a.map((x) => x.channel)).toEqual(['whatsapp', 'inapp']);
    expect(a[0].needsTemplate).toBe(false);
  });
  it('sends nothing to people who said STOP', () => {
    const a = planActions({ type: 'test.go', postId: 'p', at: noon }, contact({ optedOut: true }), noon);
    expect(a.every((x) => x.channel === 'inapp')).toBe(true);
  });
  it('waits 24 hours after the plan is accepted, and never at night', () => {
    const a = planActions({ type: 'plan.accepted', postId: 'p', at: night }, contact(), night);
    const w = a.find((x) => x.channel === 'whatsapp')!;
    expect(w.sendAt).toBeGreaterThanOrEqual(night + 24 * 3_600_000);
    expect(inQuietHours(w.sendAt)).toBe(false);
    expect(w.needsTemplate).toBe(true); // 24h later the free-text window has closed
  });
  it('skips a nudge if one was sent in the last day', () => {
    const a = planActions({ type: 'test.noreplies', postId: 'p', at: noon }, contact({ lastNudgeAt: noon - 3_600_000 }), noon);
    expect(a.filter((x) => x.channel === 'whatsapp')).toHaveLength(0);
  });
  it('mentor handoff goes by email even without a contact', () => {
    const a = planActions({ type: 'stuck', postId: 'p', at: noon, payload: { mentorEmail: 'm@x.rw' } }, null, noon);
    expect(a.map((x) => x.channel)).toEqual(['email']);
  });
});

describe('templates', () => {
  it('fills variables', () => {
    expect(render('go_build', { yes: 3, total: 5, link: 'x' })).toContain('3 of 5');
  });
});

describe('scheduler', () => {
  it('queues and sends due messages once, and counts the nudge', async () => {
    const store = new MemoryStore();
    await store.saveContact(contact());
    await handleEvent(store, { type: 'test.noreplies', postId: 'p', at: noon, payload: { say: 'hello' } }, 'c1', noon);
    const sent: string[] = [];
    const r = await processDue(store, async (a, to) => { sent.push(a.channel + ':' + to); return { ok: true, dryRun: false }; }, noon);
    expect(r.sent).toBe(2); // whatsapp + inapp
    expect(sent).toContain('whatsapp:250788000000');
    expect((await store.contact('c1'))!.lastNudgeAt).toBe(noon);
    expect((await processDue(store, async () => ({ ok: true, dryRun: false }), noon)).sent).toBe(0);
  });
  it('holds messages that come due at night', async () => {
    const store = new MemoryStore();
    await store.saveContact(contact());
    await handleEvent(store, { type: 'problem.sent', postId: 'p', at: noon }, 'c1', noon);
    const r = await processDue(store, async () => ({ ok: true, dryRun: false }), night);
    expect(r.held).toBe(1);
  });
  it('drops messages for people who said STOP after they were queued', async () => {
    const store = new MemoryStore();
    await store.saveContact(contact());
    await handleEvent(store, { type: 'problem.sent', postId: 'p', at: noon }, 'c1', noon);
    await store.saveContact(contact({ optedOut: true }));
    const r = await processDue(store, async () => ({ ok: true, dryRun: false }), noon);
    expect(r.skipped).toBeGreaterThanOrEqual(1);
    expect((await store.log()).find((x) => x.channel === 'whatsapp')!.result?.error).toBe('opted out');
  });
});

describe('channels', () => {
  const a = { channel: 'whatsapp' as const, template: 'test_message' as const, vars: { say: 'hi' }, sendAt: noon, nudge: false, postId: 'p' };
  it('is a dry run without credentials', async () => {
    expect(await send(a, '250788000000', {})).toEqual({ ok: true, dryRun: true });
  });
  it('sends WhatsApp text with the STOP footer', async () => {
    let body = '';
    const f = (async (_u: string, init: RequestInit) => { body = String(init.body); return new Response('{}', { status: 200 }); }) as unknown as typeof fetch;
    const r = await send(a, '250788000000', { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '1' }, f);
    expect(r.ok).toBe(true);
    expect(body).toContain('Reply STOP to end.');
  });
  it('uses a template outside the 24-hour window', async () => {
    let body = '';
    const f = (async (_u: string, init: RequestInit) => { body = String(init.body); return new Response('{}', { status: 200 }); }) as unknown as typeof fetch;
    await send({ ...a, needsTemplate: true }, '250788000000', { WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '1' }, f);
    expect(JSON.parse(body).type).toBe('template');
  });
});

describe('crypto', () => {
  const key = '00'.repeat(32);
  it('round-trips an encrypted number and hides it', () => {
    const e = encrypt('250788123456', key);
    expect(e).not.toContain('788');
    expect(decrypt(e, key)).toBe('250788123456');
  });
  it('hashes phone numbers the same way each time', () => {
    expect(hashPhone('+250 788 123 456', 's')).toBe(hashPhone('250788123456', 's'));
    expect(hashPhone('250788123456', 's')).not.toBe(hashPhone('250788123456', 't'));
  });
  it('checks the WhatsApp signature', () => {
    const raw = '{"a":1}', sig = 'sha256=' + createHmac('sha256', 'sec').update(raw).digest('hex');
    expect(validSignature(raw, sig, 'sec')).toBe(true);
    expect(validSignature(raw, sig, 'other')).toBe(false);
    expect(validSignature(raw, null, 'sec')).toBe(false);
  });
});
