/**
 * The bot in the middle. People answer by WhatsApp or by email reply; the bot finds the chat and passes it on.
 * Nobody sees anyone's number or address.
 */
import { isStop } from '@/automation/policy';

/** Each help chat gets its own reply address: help+<id>@<domain>. */
export const replyAddress = (requestId: string, domain: string) => `help+${requestId}@${domain}`;

/** Find the chat id in the address an email reply was sent to. */
export function parseReplyTo(to: string): string | null {
  const m = to.toLowerCase().match(/help\+([a-z0-9-]{3,64})@/);
  return m ? m[1] : null;
}

/** Keep only the new words of an email reply: drop quoted lines and everything from "On … wrote:". */
export function cleanReply(text: string): string {
  const out: string[] = [];
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (/^\s*>/.test(line)) continue;
    if (/^On .+wrote:\s*$/i.test(line.trim()) || /^-{2,}\s*(Original Message|Forwarded)/i.test(line.trim())) break;
    out.push(line);
  }
  return out.join('\n').trim().slice(0, 500);
}

export type Route = { kind: 'stop' } | { kind: 'help'; requestId: string } | { kind: 'problem' };

/**
 * Where an incoming WhatsApp message goes: STOP ends messages; with an open help chat it joins that chat;
 * otherwise it is a new problem and Oasis makes a plan.
 */
export function routeWhatsApp(text: string, openRequestId: string | null): Route {
  if (isStop(text)) return { kind: 'stop' };
  if (openRequestId) return { kind: 'help', requestId: openRequestId };
  return { kind: 'problem' };
}
