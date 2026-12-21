import type { QueuedAction } from './store';
import type { Template } from './types';

/** The bot's own questions that a short reply can answer without AI. */
export const ASKS: Template[] = ['metoo_checkin', 'invest_check'];
/** A reply answers the bot's last question only for 3 days; after that Oasis answers it like any message. */
export const ASK_TTL = 3 * 24 * 3_600_000;

/** The latest question the bot sent this person, still fresh. Pure, so it is easy to test. */
export function lastAsk(sent: QueuedAction[], contactId: string, now: number): QueuedAction | null {
  return sent
    .filter((a) => a.contactId === contactId && a.done && a.result?.ok && a.channel !== 'inapp' && ASKS.includes(a.template) && now - a.sendAt < ASK_TTL)
    .sort((a, b) => b.sendAt - a.sendAt)[0] ?? null;
}

/**
 * Answer "4", "INVEST", "YES", "NO" or "HELP" to the bot's last question. Returns null when it is not an answer,
 * so Oasis takes the message. Plain text; links only https.
 */
export function quickReply(text: string, ask: QueuedAction | null, appUrl?: string): string | null {
  if (!ask) return null;
  const t = text.trim().toLowerCase().replace(/[.!]+$/, '');
  const title = String(ask.vars.title ?? 'this problem');
  const base = appUrl && /^https:\/\//.test(appUrl) ? appUrl.replace(/\/$/, '') : '';
  if (ask.template === 'metoo_checkin') {
    if (/^[1-5]$/.test(t)) return `Thank you: ${t} of 5 for "${title}". Want to back a fix? Reply INVEST.`;
    if (t === 'invest') return `Good. Open "${title}" in Tornship and tap Invest${base ? `: ${base}/invest/${ask.postId}` : '.'} Agree terms in writing before any money moves.`;
  }
  if (ask.template === 'invest_check') {
    if (t === 'yes') return 'Good. Agree terms in writing, meet in person, and pay in parts as work is done.';
    if (t === 'no') return `Thanks for telling us. Founders can be slow. Other pitches are on Tornship${base ? `: ${base}/discover` : '.'}`;
    if (t === 'help') return 'Ask your question here and Oasis will answer. Never send money before you meet and agree in writing.';
  }
  return null;
}
