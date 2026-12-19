/**
 * Server side of the bot relay. A reply arrives (WhatsApp or email), the bot puts it in the chat and
 * queues it for the other person, with the usual rules (opt-in, quiet hours, STOP, 24-hour window).
 */
import { handleEvent, type Store } from '@/automation/store';
import { checkText } from './flow';

export type RelayResult = { ok: true; to: 'solver' | 'helper' } | { ok: false; reason: string };

export async function relayInbound(store: Store, i: { requestId: string; contactId: string; text: string; via: 'whatsapp' | 'email' }, now: number): Promise<RelayResult> {
  const t = await store.thread(i.requestId);
  if (!t) return { ok: false, reason: 'no chat' };
  if (!t.open) return { ok: false, reason: 'chat closed' };
  const from = i.contactId === t.solver ? 'solver' : i.contactId === t.helper ? 'helper' : null;
  if (!from) return { ok: false, reason: 'not in this chat' }; // a stranger cannot write into someone's chat
  const bad = checkText(i.text);
  if (bad) return { ok: false, reason: bad };
  t.msgs.push({ from, text: i.text.trim(), via: i.via, at: now });
  await store.saveThread(t);
  const to = from === 'solver' ? 'helper' : 'solver';
  await handleEvent(store, {
    type: 'help.message', postId: t.postId, at: now,
    payload: { to, requestId: t.requestId, title: t.title, from: from === 'solver' ? 'Solver' : t.helperName, text: i.text.trim() },
  }, to === 'solver' ? t.solver : t.helper, now);
  return { ok: true, to };
}
