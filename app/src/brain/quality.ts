/**
 * Oasis quality guard. Every plan and answer is checked before a person sees it, with the same checks the
 * test set uses (src/brain/eval). A plan that fails a check is repaired field by field from the playbook,
 * so a bad AI answer never reaches the screen. Pure: no network, easy to test.
 */
import { playbookFor } from './business';
import { kitFallback } from './model';
import { AI_NOTE, hasPhone } from './safe';
import type { Kit, Problem, ProblemModel } from './types';

export type Issue =
  | 'phone' | 'markup' | 'http_link' | 'promise' | 'price_zero' | 'price_far' | 'cost_over_price' | 'community_price'
  | 'say_long' | 'say_no_reply' | 'week_count' | 'week_day' | 'empty_idea' | 'no_risk' | 'no_note';

/** Words that promise money or certainty. Oasis never says them. */
export const PROMISE = /\b(guarantee[ds]?|risk[- ]free|double your money|get rich|sure profit|no risk|100% (?:profit|safe|sure))\b/i;
/** A price more than this many times above or below the playbook guess is treated as a mistake. */
export const PRICE_SPREAD = 8;

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const MARKUP = /(\*\*|__|^#{1,6}\s|<[a-z/][^>]*>|\[[^\]]+\]\([^)]+\))/im;
const HTTP = /\bhttp:\/\//i;

/** Text checks shared by plans and answers. */
export function textIssues(t: string): Issue[] {
  const out: Issue[] = [];
  if (hasPhone(t)) out.push('phone');
  if (MARKUP.test(t)) out.push('markup');
  if (HTTP.test(t)) out.push('http_link');
  if (PROMISE.test(t)) out.push('promise');
  return out;
}

/** Everything wrong with a plan, for this problem. Empty means it passes. */
export function checkKit(k: Kit, p: Problem, m: ProblemModel): Issue[] {
  const out = new Set<Issue>();
  const all = [k.who, k.cope, k.idea.title, k.idea.how, k.name, k.say, k.earn, k.risk, ...k.needs, ...k.week].join('\n');
  for (const i of textIssues(all)) out.add(i);
  if (m.mode === 'business') {
    const guess = playbookFor(p).price || 1000;
    if (k.price <= 0) out.add('price_zero');
    else if (k.price > guess * PRICE_SPREAD || k.price < guess / PRICE_SPREAD) out.add('price_far');
    if (k.price > 0 && k.cost >= k.price) out.add('cost_over_price');
  } else if (k.price !== 0) out.add('community_price');
  if (words(k.say) > 45) out.add('say_long');
  if (!/reply yes or no\.?\s*$/i.test(k.say.trim())) out.add('say_no_reply');
  if (k.week.length !== 3) out.add('week_count');
  else if (!k.week.every((w) => /^day\s*\d/i.test(w.trim()))) out.add('week_day');
  if (!k.idea.title.trim()) out.add('empty_idea');
  if (!k.risk.trim()) out.add('no_risk');
  return [...out];
}

/**
 * Fix a plan that failed checks: each broken part comes from the starter plan for this problem.
 * Returns the plan and what was fixed, so the fixes can be counted.
 */
export function repairKit(k: Kit, p: Problem, m: ProblemModel): { kit: Kit; fixed: Issue[] } {
  const issues = checkKit(k, p, m);
  if (!issues.length) return { kit: k, fixed: [] };
  const f = kitFallback(p, m);
  const has = (...x: Issue[]) => x.some((i) => issues.includes(i));
  const bad = (t: string) => textIssues(t).length > 0;
  const keep = (t: string, alt: string) => (bad(t) ? alt : t);
  const kit: Kit = {
    ...k,
    who: keep(k.who, f.who), cope: keep(k.cope, ''), name: keep(k.name, f.name),
    idea: { title: !k.idea.title.trim() || bad(k.idea.title) ? f.idea.title : k.idea.title, how: keep(k.idea.how, f.idea.how) },
    earn: keep(k.earn, f.earn), risk: !k.risk.trim() || bad(k.risk) ? f.risk : k.risk,
    needs: k.needs.filter((n) => !bad(n)),
    say: has('say_long', 'say_no_reply') || bad(k.say) ? f.say : k.say,
    week: has('week_count', 'week_day') || k.week.some(bad) ? f.week : k.week,
    price: has('price_zero', 'price_far', 'community_price') ? f.price : k.price,
    cost: has('price_zero', 'price_far', 'cost_over_price', 'community_price') ? f.cost : k.cost,
  };
  if (!kit.needs.length) kit.needs = f.needs;
  return { kit, fixed: issues };
}

/** Everything wrong with a free answer. Every answer carries the "can be wrong" note. */
export function checkAnswer(a: { text: string; note: string }): Issue[] {
  const out = textIssues(a.text);
  if (a.note !== AI_NOTE) out.push('no_note');
  return out;
}
