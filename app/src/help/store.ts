/**
 * Paid help on this phone, until requests move to the database (0004_paid_help.sql).
 * Every change records the bot messages it causes in the outbox, so the Oasis button shows "Will send".
 */
import { record } from '@/automation/outbox';
import { helpEvents } from './events';
import { markPaid, setPrice, deliver, type HelpRequest, type Step } from './flow';
import { suggestPrice, rwf } from './money';

const KEY = 'echo:help';

export function loadHelp(): HelpRequest[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as HelpRequest[]; } catch { return []; }
}
export const findHelp = (id: string) => loadHelp().find((r) => r.id === id) ?? null;

function write(list: HelpRequest[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100))); window.dispatchEvent(new Event('echo:change')); } catch { /* ignore */ }
}

/** Save a step's result, queue its bot messages, and let sample helpers answer. */
export function commit(step: Step, now = Date.now()): Step {
  if (!step.ok) return step;
  const list = loadHelp();
  const before = list.find((r) => r.id === step.req.id) ?? null;
  let req = step.req;
  record(helpEvents(before, req, now), req.title, now);
  const auto = req.sample ? sampleReply(req, now) : null;
  if (auto) { record(helpEvents(req, auto, now), req.title, now); req = auto; }
  write([req, ...list.filter((r) => r.id !== req.id)]);
  return { ok: true, req };
}

/** Sample helpers are pretend people (labelled Sample). They set a price and deliver so the steps can be tried. */
function sampleReply(r: HelpRequest, now: number): HelpRequest | null {
  if (r.status === 'asked') {
    const s = setPrice(r, suggestPrice(r.ask), now);
    if (!s.ok) return null;
    return { ...s.req, msgs: [...s.req.msgs, { id: `${now}-s`, from: 'helper', via: 'app', at: now, text: `Sample answer: I can do this for ${rwf(s.req.price!)}. I start the day you pay.` }] };
  }
  if (r.status === 'paid') {
    const d = deliver(r, 'Sample answer: done. Here is what I found: 3 people to call first, and the cheapest supplier near you.', now + 1);
    return d.ok ? d.req : null;
  }
  return null;
}

/**
 * Pay. Practice only: no money moves and nothing is asked from mobile money.
 * When a licensed payment company is connected, the server starts the payment and only its confirmation marks it paid.
 */
export function practicePay(r: HelpRequest, now = Date.now()): Step {
  return commit(markPaid(r, `practice-${now.toString(36)}`, true, now), now);
}
