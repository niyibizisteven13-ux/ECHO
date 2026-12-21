import { problemModel } from './model';
import { hasPhone, plain } from './safe';
import type { Problem, ProblemModel } from './types';

/** The three paths a person sees. */
export type Path = 'sell' | 'fix' | 'connect';

export type TriageBlock = 'too_short' | 'phone' | 'emergency';

export interface Triage {
  ok: boolean;
  block?: TriageBlock;
  /** One short line to show the person. */
  message: string;
  path: Path;
  model: ProblemModel;
  /** The cleaned problem, safe to store and send to the plan builder. */
  problem: Problem;
}

export const EMERGENCY = /\b(suicide|kill myself|end my life|rape|raped|being abused|beaten|kidnapped|bleeding|unconscious|not breathing|drowning|overdose|stabbed|(?:being|was|were|got) attacked|on fire|beat(?:ing|s)? (?:me|him|her|his|my|their|a child|children)|fire (?:in|at) (?:our|my|the))\b/i;

export const PATH_LABEL: Record<Path, string> = {
  sell: 'Sell: people may pay for this fix',
  fix: 'Fix together: a shared problem the community can solve',
  connect: 'Connect: two sides need to meet',
};

/**
 * First look at a new problem, before any AI. Pure and fast, so every door
 * (web form, WhatsApp, plugin) can run it. Blocks phone numbers and danger, picks a path.
 */
export function triage(input: Problem): Triage {
  const raw = `${input.title ?? ''} ${input.body ?? ''}`;
  const problem: Problem = {
    title: plain(input.title, 160).trim(),
    body: plain(input.body, 1000).trim(),
    category: plain(input.category, 40).trim(),
    area: plain(input.area, 60).trim(),
  };
  const model = problemModel(problem);
  const path: Path = model.mode === 'community' ? 'fix' : model.way === 'Connect people' ? 'connect' : 'sell';
  const base = { path, model, problem };

  if (EMERGENCY.test(raw)) {
    return { ...base, ok: false, block: 'emergency', message: 'This sounds urgent. If someone is in danger, call 112 (Rwanda emergency) now. Tornship is not an emergency service.' };
  }
  if (hasPhone(raw)) {
    return { ...base, ok: false, block: 'phone', message: 'Please remove the phone number. Tornship never stores phone numbers.' };
  }
  if (problem.title.length < 5 || problem.title.split(/\s+/).length < 2) {
    return { ...base, ok: false, block: 'too_short', message: 'Say a little more: who has the problem, and what happens?' };
  }
  return { ...base, ok: true, message: PATH_LABEL[path] };
}
