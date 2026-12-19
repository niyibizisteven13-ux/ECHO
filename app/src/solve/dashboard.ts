import { kind, pct, sum, testResult, yesTalks, type SolveState } from './engine';

export interface Ask { text: string; cta: string }

/** The one thing Echo needs from the person right now. Everything else Echo does by itself. */
export function askFor(s: SolveState): Ask {
  if (s.done) return { text: 'All done. Echo will check in every Monday.', cta: 'Open' };
  const k = kind(s);
  switch (k) {
    case 'auto': return { text: 'Check your plan and tap Start.', cta: 'See plan' };
    case 'test': case 'test2':
      return s.talks.length < 3
        ? { text: `Tap what ${3 - s.talks.length} more ${3 - s.talks.length === 1 ? 'person' : 'people'} said.`, cta: 'Tap answers' }
        : { text: testResult(s, k === 'test2') === 'go' ? 'Good news: enough YES. See your result.' : 'See your result.', cta: 'See result' };
    case 'build': return { text: 'Open Claude to build it, then tap It is ready.', cta: 'Build' };
    case 'sell': case 'sell2':
      return s.sales.length === 0 ? { text: 'Make your first sale today.', cta: 'Sell' } : { text: 'Log today\'s sales.', cta: 'Log sales' };
    case 'grow': return { text: 'Ask each customer to bring one more.', cta: 'Grow' };
    case 'pivot': case 'rethink': return { text: 'Ask 3 more people, or keep going.', cta: 'Decide' };
    default: return { text: 'Do the next step.', cta: 'Continue' };
  }
}

/** What Echo is doing for the person in the background, for the current step. Messages go out only when channels are connected. */
export function autopilotLines(s: SolveState): string[] {
  const k = s.done ? 'done' : kind(s);
  const lines: string[] = [];
  if (k === 'auto' || k === 'test' || k === 'test2') lines.push('If nobody replies in 24 hours, Echo nudges you on WhatsApp.');
  if (k === 'test' || k === 'test2') lines.push(`Echo counts the answers (${yesTalks(s)} YES so far) and decides for you.`);
  if (k === 'build' || k === 'test') lines.push('When it is a go, Echo sends you a ready build prompt for Claude.');
  if (k === 'sell' || k === 'sell2') lines.push('Echo asks each new customer what to fix.');
  if (k === 'grow' || k === 'done') lines.push('Every Monday: sales, money left and one action, by WhatsApp and email.');
  if (k === 'pivot') lines.push('If you get stuck twice, Echo sends your plan to a mentor.');
  lines.push('Never between 20:00 and 07:00. Reply STOP any time.');
  return lines;
}

export function summary(s: SolveState) {
  return { pct: s.done ? 100 : pct(s), sales: sum(s.sales), ask: askFor(s), lines: autopilotLines(s) };
}
