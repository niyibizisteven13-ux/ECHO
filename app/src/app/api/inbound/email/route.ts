import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { encrypt, hashEmail } from '@/automation/crypto';
import { botAnswer } from '@/brain/agent/bot';
import { claudeAgent } from '@/brain/agent/claude';
import { claudeModel } from '@/lib/claude';
import { isStop } from '@/automation/policy';
import { getStore, sender } from '@/automation/runtime';
import { handleEvent, processDue } from '@/automation/store';
import { lastAsk, quickReply } from '@/automation/replies';
import { relayInbound } from '@/help/inbound';
import { cleanReply, parseReplyTo } from '@/help/relay';

/**
 * Email replies. The email provider's inbound webhook posts { from, to, text } here with the shared secret.
 * The reply address names the chat (help+<id>@domain); the bot keeps only the new words and passes them on.
 */
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export async function POST(req: Request) {
  const secret = process.env.INBOUND_EMAIL_SECRET, salt = process.env.PHONE_SALT;
  if (!secret || !salt) return NextResponse.json({ error: 'not configured' }, { status: 503 });
  if (!same(req.headers.get('x-echo-inbound-secret') ?? '', secret)) return NextResponse.json({ error: 'forbidden' }, { status: 401 });
  let b: { from?: string; to?: string; text?: string };
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }
  const from = (b.from ?? '').match(/[^\s<>]+@[^\s<>]+/)?.[0];
  const requestId = parseReplyTo(b.to ?? '');
  const toOasis = /(^|[\s<,])oasis@/i.test(b.to ?? '');
  if (!from || (!requestId && !toOasis)) return NextResponse.json({ error: 'unknown chat' }, { status: 404 });
  const store = getStore(), now = Date.now(), id = hashEmail(from, salt);
  const text = cleanReply(b.text ?? '');
  if (!requestId) {
    // An email to oasis@: writing in is the opt-in for answers to it. The address is kept encrypted.
    const key = process.env.ECHO_DATA_KEY;
    if (!key) return NextResponse.json({ error: 'not configured' }, { status: 503 });
    const c = (await store.contact(id)) ?? { id, channels: {}, optedOut: false };
    if (isStop(text)) { c.optedOut = true; await store.saveContact(c); return NextResponse.json({ ok: true, stopped: true }); }
    c.optedOut = false; c.lastInboundAt = now;
    c.channels.email = { to: c.channels.email?.to ?? encrypt(from, key), optedIn: true };
    await store.saveContact(c);
    const answer = quickReply(text, lastAsk(await store.sentTo(id), id, now), process.env.NEXT_PUBLIC_MAIN_URL)
      ?? await botAnswer(text.slice(0, 1000), claudeAgent(), claudeModel(), process.env.NEXT_PUBLIC_MAIN_URL);
    await handleEvent(store, { type: 'oasis.reply', postId: id, at: now, payload: { text: answer } }, id, now);
    await processDue(store, sender(), now);
    return NextResponse.json({ ok: true });
  }
  if (isStop(text)) {
    const c = await store.contact(id);
    if (c) { c.optedOut = true; await store.saveContact(c); }
    return NextResponse.json({ ok: true, stopped: true });
  }
  const r = await relayInbound(store, { requestId, contactId: id, text, via: 'email' }, now);
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 422 });
  await processDue(store, sender(), now);
  return NextResponse.json({ ok: true });
}
