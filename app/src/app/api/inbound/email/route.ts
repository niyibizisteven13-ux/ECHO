import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { hashEmail } from '@/automation/crypto';
import { isStop } from '@/automation/policy';
import { getStore, sender } from '@/automation/runtime';
import { processDue } from '@/automation/store';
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
  if (!from || !requestId) return NextResponse.json({ error: 'unknown chat' }, { status: 404 });
  const store = getStore(), now = Date.now(), id = hashEmail(from, salt);
  const text = cleanReply(b.text ?? '');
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
