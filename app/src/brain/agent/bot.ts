/**
 * Oasis in WhatsApp and email. Same agent and rules as the app; the answer is plain text with https links back
 * into Echo for anything that changes data (the person taps there). Never pays, never messages anyone else.
 */
import type { JsonModel } from '../oasis';
import { type AgentModel, runAgent } from './agent';
import { parseResult, resultText } from './parse';
import type { Snapshot } from './types';

const EMPTY: Snapshot = { screen: '/', posts: [], projects: [], signedIn: false };
const https = (u: string | undefined) => (u && /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(u) ? u.replace(/\/$/, '') : null);

export async function botAnswer(text: string, model: AgentModel | null, kit: JsonModel | null, appUrl?: string): Promise<string> {
  const base = https(appUrl);
  const r = parseResult(text);
  if (r) {
    // Solve progress lives in the app for now, so the bot counts it and links back to add it with one tap.
    return [`Got it: ${resultText(r)}.`, base ? `Add it to your project here: ${base}/solve` : 'Open Tornship and tell Oasis the same words to add it.', 'Oasis is AI and can be wrong.'].join('\n');
  }
  const res = await runAgent([{ role: 'user', text }], EMPTY, model, kit);
  if (!res.ok) return res.message;
  const links = base ? res.reply.actions.map((a) => `${a.label}: ${base}${a.route.replace(/\?.*$/, '')}`) : [];
  return [res.reply.text, ...links, 'Oasis is AI and can be wrong.'].join('\n').slice(0, 1400);
}
