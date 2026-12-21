import { NextResponse } from 'next/server';
import { buildKit } from '@/brain/oasis';
import { encrypt, hashPhone, validSignature } from '@/automation/crypto';
import { relayInbound } from '@/help/inbound';
import { routeWhatsApp } from '@/help/relay';
import { getStore, sender } from '@/automation/runtime';
import { handleEvent, processDue } from '@/automation/store';
import { lastAsk, quickReply } from '@/automation/replies';
import { claudeModel } from '@/lib/claude';
import { botAnswer } from '@/brain/agent/bot';
import { claudeAgent } from '@/brain/agent/claude';

/** Meta calls this once to verify the webhook. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const ok = u.searchParams.get('hub.mode') === 'subscribe' && u.searchParams.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN && !!process.env.WHATSAPP_VERIFY_TOKEN;
  return ok ? new NextResponse(u.searchParams.get('hub.challenge') ?? '', { status: 200 }) : new NextResponse('forbidden', { status: 403 });
}

interface Inbound { entry?: Array<{ changes?: Array<{ value?: { messages?: Array<{ from?: string; type?: string; text?: { body?: string } }> } }> }> }

export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET, salt = process.env.PHONE_SALT, dataKey = process.env.ECHO_DATA_KEY;
  if (!secret || !salt || !dataKey) return NextResponse.json({ error: 'not configured' }, { status: 503 });
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get('x-hub-signature-256'), secret)) return NextResponse.json({ error: 'bad signature' }, { status: 401 });
  let data: Inbound;
  try { data = JSON.parse(raw); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }

  const store = getStore(), now = Date.now();
  for (const e of data.entry ?? []) for (const ch of e.changes ?? []) for (const m of ch.value?.messages ?? []) {
    if (!m.from || m.type !== 'text' || !m.text?.body) continue;
    const id = hashPhone(m.from, salt);
    const known = await store.contact(id);
    const c = known ?? { id, channels: { whatsapp: { to: encrypt(m.from, dataKey), optedIn: true } }, optedOut: false };
    c.lastInboundAt = now;
    const route = routeWhatsApp(m.text.body, await store.openThreadFor(id));
    if (route.kind === 'stop') { c.optedOut = true; await store.saveContact(c); continue; }
    c.optedOut = false;
    c.channels.whatsapp = { to: c.channels.whatsapp?.to ?? encrypt(m.from, dataKey), optedIn: true };
    await store.saveContact(c);
    // A reply in a paid-help chat: the bot passes it to the other person.
    if (route.kind === 'help') { await relayInbound(store, { requestId: route.requestId, contactId: id, text: m.text.body, via: 'whatsapp' }, now); continue; }
    if (!known) {
      // First message is the problem. Oasis builds the plan and Echo replies.
      const title = m.text.body.slice(0, 160);
      const kit = await buildKit({ title }, claudeModel());
      await handleEvent(store, { type: 'problem.sent', postId: id, at: now, payload: { fix: kit.idea.title, say: kit.say } }, id, now);
    } else {
      // A short answer to the bot's own question ("4", "INVEST", "YES") gets a quick reply without AI.
      const quick = quickReply(m.text.body, lastAsk(await store.sentTo(id), id, now), process.env.NEXT_PUBLIC_MAIN_URL);
      if (quick) { await handleEvent(store, { type: 'oasis.reply', postId: id, at: now, payload: { text: quick } }, id, now); continue; }
      // After that, Oasis answers like in the app: questions, "3 said yes", "sold 2", what to do next.
      const text = await botAnswer(m.text.body.slice(0, 1000), claudeAgent(), claudeModel(), process.env.NEXT_PUBLIC_MAIN_URL);
      await handleEvent(store, { type: 'oasis.reply', postId: id, at: now, payload: { text } }, id, now);
    }
  }
  await processDue(store, sender(), now);
  return NextResponse.json({ ok: true });
}
