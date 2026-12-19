import { describe, expect, it } from 'vitest';
import { MemoryStore } from '@/automation/store';
import { relayInbound } from '../inbound';

const T = Date.UTC(2026, 11, 19, 9, 0); // 11:00 Kigali
async function setup() {
  const s = new MemoryStore();
  await s.saveContact({ id: 'sol', optedOut: false, lastInboundAt: T, channels: { whatsapp: { to: 'enc:s', optedIn: true } } });
  await s.saveContact({ id: 'hel', optedOut: false, lastInboundAt: T, channels: { email: { to: 'enc:h', optedIn: true } } });
  await s.saveThread({ requestId: 'h-1', postId: 'p1', title: 'Fuel', helperName: 'Aline', solver: 'sol', helper: 'hel', open: true, msgs: [] });
  return s;
}

describe('bot relay', () => {
  it('passes a WhatsApp reply to the helper by email', async () => {
    const s = await setup();
    expect(await relayInbound(s, { requestId: 'h-1', contactId: 'sol', text: 'Tuesday works', via: 'whatsapp' }, T)).toEqual({ ok: true, to: 'helper' });
    const q = await s.log();
    const mail = q.find((a) => a.channel === 'email')!;
    expect(mail).toMatchObject({ contactId: 'hel', template: 'help_relay', vars: { from: 'Solver', text: 'Tuesday works' } });
    expect(q.some((a) => a.channel === 'whatsapp')).toBe(false); // the helper only opted in to email
    expect((await s.thread('h-1'))!.msgs).toHaveLength(1);
    expect(await s.openThreadFor('hel')).toBe('h-1');
  });
  it('strangers, phone numbers and closed chats are refused', async () => {
    const s = await setup();
    expect(await relayInbound(s, { requestId: 'h-1', contactId: 'x', text: 'hi', via: 'whatsapp' }, T)).toMatchObject({ ok: false, reason: 'not in this chat' });
    expect(await relayInbound(s, { requestId: 'h-1', contactId: 'hel', text: 'call 078 123 4567', via: 'email' }, T)).toMatchObject({ ok: false });
    const t = (await s.thread('h-1'))!; t.open = false; await s.saveThread(t);
    expect(await relayInbound(s, { requestId: 'h-1', contactId: 'hel', text: 'ok', via: 'email' }, T)).toMatchObject({ ok: false, reason: 'chat closed' });
    expect(await s.openThreadFor('hel')).toBeNull();
  });
});
