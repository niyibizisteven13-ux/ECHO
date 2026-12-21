export type Channel = 'whatsapp' | 'email' | 'telegram' | 'inapp';

export type EventType =
  | 'problem.sent' | 'plan.accepted' | 'test.noreplies' | 'test.go' | 'test.more' | 'test.pivot'
  | 'build.ready' | 'sale.first' | 'stuck' | 'weekly'
  | 'help.asked' | 'help.priced' | 'help.paid' | 'help.delivered' | 'help.done' | 'help.message'
  | 'oasis.reply'
  | 'metoo.added' | 'invest.offer' | 'invest.check';

export interface EchoEvent {
  type: EventType;
  postId: string;
  at: number; // ms
  payload?: Record<string, unknown>;
}

export type Template =
  | 'plan_ready' | 'test_message' | 'nudge_no_replies' | 'go_build' | 'ask_more' | 'pivot_questions'
  | 'build_ready' | 'first_sale' | 'customer_fix_question' | 'mentor_handoff' | 'weekly_numbers'
  | 'help_asked' | 'help_priced' | 'help_paid' | 'help_delivered' | 'help_payout' | 'help_relay'
  | 'oasis_reply'
  | 'metoo_checkin' | 'invest_offer' | 'invest_check';

export interface Contact {
  /** Salted hash of the phone number. The number itself is never stored. */
  id: string;
  channels: Partial<Record<Channel, { to: string; optedIn: boolean }>>;
  optedOut: boolean;
  lastInboundAt?: number;
  lastNudgeAt?: number;
}

export interface Action {
  channel: Channel;
  template: Template;
  vars: Record<string, string | number>;
  /** When it may be sent. Already moved out of quiet hours. */
  sendAt: number;
  /** A nudge counts toward the one-per-day limit. */
  nudge: boolean;
  /** WhatsApp outside the 24-hour window must use an approved template message. */
  needsTemplate?: boolean;
  postId: string;
}

export interface SendResult { ok: boolean; dryRun: boolean; id?: string; error?: string }
