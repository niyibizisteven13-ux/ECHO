/**
 * Echo's bot reaches out, never the person: a follow-up after Me too, and an offer passed to a founder.
 * Kept apart from outbox.ts so screens that never use it (posting) stay light. Practice only until WhatsApp and email are live.
 */
import { loadOutbox, record, type OutMsg } from './outbox';
import type { EchoEvent, Template } from './types';

export { record };

/** Me too: Echo's bot follows up with the person, once per post. The person never has to message anyone. */
export function metooEvents(id: string, title: string, now: number): EchoEvent[] {
  return [{ type: 'metoo.added', postId: id, at: now, payload: { title: clip(title) } }];
}

/** An offer on a pitch: the bot tells the founder now, and checks with the backer in 3 days. */
export function investEvents(id: string, title: string, offer: string, now: number): EchoEvent[] {
  const t = clip(title);
  return [
    { type: 'invest.offer', postId: id, at: now, payload: { to: 'founder', title: t, offer } },
    { type: 'invest.check', postId: id, at: now, payload: { to: 'backer', title: t } },
  ];
}

const clip = (t: string) => { const x = t.replace(/^Pitch:\s*/i, '').trim(); return x.length > 60 ? x.slice(0, 59).trimEnd() + '…' : x; };

/** True once the bot has already planned this kind of message for this post, so a second tap asks nothing new. */
export const planned = (postId: string, template: Template, box: OutMsg[] = loadOutbox()) => box.some((m) => m.postId === postId && m.template === template);

