import { canNudge, HOURS, nextAllowed, within24h } from './policy';
import type { Action, Channel, Contact, EchoEvent, Template } from './types';

/** What each event triggers, and how long to wait. Quiet hours and limits are applied afterwards. */
const RULES: Record<EchoEvent['type'], Array<{ template: Template; delayH: number; nudge: boolean; channels: Channel[] }>> = {
  'problem.sent': [{ template: 'plan_ready', delayH: 0, nudge: false, channels: ['whatsapp', 'inapp'] }],
  'plan.accepted': [{ template: 'nudge_no_replies', delayH: 24, nudge: true, channels: ['whatsapp', 'inapp'] }],
  'test.noreplies': [{ template: 'nudge_no_replies', delayH: 0, nudge: true, channels: ['whatsapp', 'inapp'] }],
  'test.go': [
    { template: 'go_build', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] },
    { template: 'build_ready', delayH: 48, nudge: true, channels: ['whatsapp', 'inapp'] },
  ],
  'test.more': [{ template: 'ask_more', delayH: 0, nudge: false, channels: ['whatsapp', 'inapp'] }],
  'test.pivot': [{ template: 'pivot_questions', delayH: 0, nudge: false, channels: ['whatsapp', 'inapp'] }],
  'build.ready': [{ template: 'build_ready', delayH: 0, nudge: false, channels: ['whatsapp', 'inapp'] }],
  'sale.first': [{ template: 'first_sale', delayH: 0, nudge: false, channels: ['whatsapp', 'inapp'] }],
  stuck: [{ template: 'mentor_handoff', delayH: 0, nudge: false, channels: ['email'] }],
  weekly: [{ template: 'weekly_numbers', delayH: 0, nudge: true, channels: ['whatsapp', 'email', 'inapp'] }],
  // Paid help: answers to something the person did, so never nudges. payload.to says who gets it.
  'help.asked': [{ template: 'help_asked', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  'help.priced': [{ template: 'help_priced', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  'help.paid': [{ template: 'help_paid', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  'help.delivered': [{ template: 'help_delivered', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  'help.done': [{ template: 'help_payout', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  'help.message': [{ template: 'help_relay', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  // Oasis answering a message the person just sent, on the channel they used. Never a nudge.
  'oasis.reply': [{ template: 'oasis_reply', delayH: 0, nudge: false, channels: ['whatsapp', 'email'] }],
  // Echo's bot reaches out, never the person: 2 hours after a Me too it asks the person how the problem affects them.
  'metoo.added': [{ template: 'metoo_checkin', delayH: 2, nudge: true, channels: ['whatsapp', 'email', 'inapp'] }],
  // An offer on a pitch: the bot tells the founder (payload.to = founder), so the backer never needs their number.
  'invest.offer': [{ template: 'invest_offer', delayH: 0, nudge: false, channels: ['whatsapp', 'email', 'inapp'] }],
  // Three days later the bot asks the backer (payload.to = backer) if the founder answered.
  'invest.check': [{ template: 'invest_check', delayH: 72, nudge: true, channels: ['whatsapp', 'email', 'inapp'] }],
};

const str = (x: unknown) => (x === undefined || x === null ? '' : String(x));

/**
 * Turn one event into the messages Echo will send.
 * - Only channels the person opted in to. Nothing at all if they said STOP.
 * - One nudge a day at most.
 * - Nothing between 20:00 and 07:00 Kigali.
 * - WhatsApp outside the 24-hour window is flagged to use an approved template.
 * Mentor handoffs go to the mentor (email) and are not nudges.
 */
export function planActions(ev: EchoEvent, contact: Contact | null, now: number): Action[] {
  const out: Action[] = [];
  const vars: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(ev.payload ?? {})) vars[k] = typeof v === 'number' ? v : str(v);
  for (const r of RULES[ev.type]) {
    const when = Math.max(now, ev.at) + r.delayH * HOURS;
    const sendAt = r.channels.includes('inapp') && r.channels.length === 1 ? when : nextAllowed(when);
    for (const ch of r.channels) {
      if (ch === 'inapp') { out.push({ channel: ch, template: r.template, vars, sendAt: when, nudge: false, postId: ev.postId }); continue; }
      if (ev.type !== 'stuck') {
        if (!contact || contact.optedOut) continue;
        const c = contact.channels[ch];
        if (!c || !c.optedIn) continue;
        if (r.nudge && !canNudge(contact.lastNudgeAt, sendAt)) continue;
      }
      out.push({
        channel: ch, template: r.template, vars, sendAt, nudge: r.nudge, postId: ev.postId,
        needsTemplate: ch === 'whatsapp' ? !within24h(contact?.lastInboundAt, sendAt) : undefined,
      });
    }
  }
  return out;
}
