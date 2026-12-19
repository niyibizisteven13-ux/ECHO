/**
 * Turn a paid-help change into bot messages. payload.to names who receives it: the solver or the helper.
 * The bot sends with the same rules as everything else (opt-in, quiet hours, STOP, 24-hour window).
 */
import type { EchoEvent } from '@/automation/types';
import { rwf } from './money';
import type { HelpRequest } from './flow';

export function helpEvents(a: HelpRequest | null, b: HelpRequest, now: number): EchoEvent[] {
  const ev: EchoEvent[] = [];
  const e = (type: EchoEvent['type'], to: 'solver' | 'helper', payload: Record<string, unknown> = {}) =>
    ev.push({ type, postId: b.postId, at: now, payload: { to, title: b.title, helper: b.helperName, requestId: b.id, ...payload } });
  const price = b.price ? rwf(b.price) : '', payout = b.payout ? rwf(b.payout) : '';
  if (!a) e('help.asked', 'helper', { ask: b.ask });
  if (a && a.status !== b.status) {
    if (b.status === 'priced') e('help.priced', 'solver', { price });
    if (b.status === 'paid') e('help.paid', 'helper', { price, payout });
    if (b.status === 'delivered') e('help.delivered', 'solver');
    if (b.status === 'done') e('help.done', 'helper', { payout });
  }
  // New chat lines go to the other side. The first line is the ask itself, already sent above.
  const seen = new Set((a?.msgs ?? b.msgs.slice(0, 1)).map((m) => m.id));
  for (const m of b.msgs) {
    if (seen.has(m.id) || m.from === 'oasis') continue;
    if (a && a.status !== b.status && b.status === 'delivered' && m.from === 'helper') continue; // the delivery note rides with "done"
    e('help.message', m.from === 'solver' ? 'helper' : 'solver', { from: m.from === 'solver' ? 'Solver' : b.helperName, text: m.text });
  }
  return ev;
}
