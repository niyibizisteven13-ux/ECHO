import { nextAllowed } from './policy';
import { planActions } from './rules';
import type { Action, Contact, EchoEvent, SendResult } from './types';

export interface QueuedAction extends Action { id: number; done?: boolean; result?: SendResult; contactId?: string }

/** Where events, queued messages and contacts live. The memory version is for tests and local runs; a Supabase version replaces it in production. */
export interface Store {
  contact(id: string): Promise<Contact | null>;
  saveContact(c: Contact): Promise<void>;
  enqueue(a: Action, contactId?: string): Promise<void>;
  due(now: number): Promise<QueuedAction[]>;
  markDone(id: number, r: SendResult): Promise<void>;
  /** Move a queued message to a later time (quiet hours). */
  reschedule(id: number, at: number): Promise<void>;
  log(postId?: string): Promise<QueuedAction[]>;
  /** Paid-help chats the bot relays: who is on each side (contact ids) and the messages. */
  thread(requestId: string): Promise<Thread | null>;
  saveThread(t: Thread): Promise<void>;
  /** The open chat a person is in, so their next WhatsApp reply goes there. */
  openThreadFor(contactId: string): Promise<string | null>;
  /** Recent messages sent to one person, newest first (so a short reply can answer the bot's last question). */
  sentTo(contactId: string): Promise<QueuedAction[]>;
}

export interface Thread {
  requestId: string;
  postId: string;
  title: string;
  helperName: string;
  solver: string;
  helper: string;
  open: boolean;
  msgs: Array<{ from: 'solver' | 'helper'; text: string; via: 'app' | 'whatsapp' | 'email'; at: number }>;
}

export class MemoryStore implements Store {
  private contacts = new Map<string, Contact>();
  private q: QueuedAction[] = [];
  private n = 0;
  async contact(id: string) { return this.contacts.get(id) ?? null; }
  async saveContact(c: Contact) { this.contacts.set(c.id, c); }
  async enqueue(a: Action, contactId?: string) { this.q.push({ ...a, id: ++this.n, contactId }); }
  async due(now: number) { return this.q.filter((x) => !x.done && x.sendAt <= now); }
  async markDone(id: number, r: SendResult) { const x = this.q.find((y) => y.id === id); if (x) { x.done = true; x.result = r; } }
  async reschedule(id: number, at: number) { const x = this.q.find((y) => y.id === id); if (x) x.sendAt = at; }
  async log(postId?: string) { return this.q.filter((x) => !postId || x.postId === postId); }
  async sentTo(contactId: string) { return this.q.filter((x) => x.contactId === contactId && x.done).reverse().slice(0, 20); }
  private threads = new Map<string, Thread>();
  async thread(id: string) { return this.threads.get(id) ?? null; }
  async saveThread(t: Thread) { this.threads.set(t.requestId, t); }
  async openThreadFor(contactId: string) {
    let best: Thread | null = null;
    for (const t of this.threads.values()) {
      if (!t.open || (t.solver !== contactId && t.helper !== contactId)) continue;
      if (!best || (t.msgs.at(-1)?.at ?? 0) > (best.msgs.at(-1)?.at ?? 0)) best = t;
    }
    return best?.requestId ?? null;
  }
}

/** Record an event: plan its messages and queue them. */
export async function handleEvent(store: Store, ev: EchoEvent, contactId: string | null, now = Date.now()) {
  const c = contactId ? await store.contact(contactId) : null;
  const actions = planActions(ev, c, now);
  for (const a of actions) await store.enqueue(a, contactId ?? undefined);
  return actions;
}

type Sender = (a: Action, to: string) => Promise<SendResult>;

/**
 * The scheduler tick. Sends everything that is due.
 * Quiet hours and opt-out are checked again at send time, so a late run can never message someone at night or after STOP.
 */
export async function processDue(store: Store, sender: Sender, now = Date.now()) {
  let sent = 0, held = 0, skipped = 0;
  for (const a of await store.due(now)) {
    const c = a.contactId ? await store.contact(a.contactId) : null;
    if (a.channel !== 'inapp' && a.template !== 'mentor_handoff') {
      if (!c || c.optedOut) { await store.markDone(a.id, { ok: false, dryRun: false, error: 'opted out' }); skipped++; continue; }
      if (nextAllowed(now) !== now) { await store.reschedule(a.id, nextAllowed(now)); held++; continue; }
    }
    const to = c?.channels[a.channel]?.to ?? (a.template === 'mentor_handoff' ? String(a.vars.mentorEmail ?? '') : '');
    if (a.channel !== 'inapp' && !to) { await store.markDone(a.id, { ok: false, dryRun: false, error: 'no address' }); skipped++; continue; }
    const r = await sender(a, to);
    await store.markDone(a.id, r);
    if (r.ok && a.nudge && c) { c.lastNudgeAt = now; await store.saveContact(c); }
    if (r.ok) sent++; else skipped++;
  }
  return { sent, held, skipped };
}
