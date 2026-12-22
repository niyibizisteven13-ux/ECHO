/**
 * Oasis researches. For every post (not only videos) and for any question a person asks, Oasis looks on the web
 * for what matters to solve it in Rwanda: who already sells a fix and at what price, rules and permits, what worked
 * elsewhere, and one change that would make the plan better. Then it improves the plan with what it found.
 *
 * Privacy: only public words go into a search (the post's title, topic and place, or a question with phone numbers,
 * emails and names of private people removed). Every fact is kept only when a real https source came back with it.
 * Cost guard: each research run is up to 4 web searches; a daily cap stops research before the bill grows
 * (OASIS_RESEARCH_DAILY, default 300 runs a day), and answers are cached for a day.
 */
import { playbookFor, playbookText } from './business';
import { verdict, type Numbers } from './agent/progress';
import { hasPhone } from './safe';
import type { Problem } from './types';
import type { ResearchModel, Source } from './video';
import { clean } from '@/lib/oembed';

export interface Research {
  /** Facts that matter for the plan (how many have it, demand, costs). */
  found: string[];
  /** Who already sells or runs a fix, with their price when known. */
  rivals: string[];
  /** Rules, permits or licences that apply in Rwanda. */
  rules: string[];
  /** What worked elsewhere that could work here. */
  ideas: string[];
  /** The one change that would make the plan better. */
  better: string;
  sources: Source[];
  /** Rules only: no AI, no web (no key, cap reached, or the search failed). */
  fallback?: boolean;
}

export const RESEARCH_TASK =
  'You are Oasis, the problem-solving assistant of Echo, an app in Rwanda. Research this problem so a first-time founder can solve it better than what exists. Use web search at most 4 times. Look for, in Rwanda first (East Africa if Rwanda has nothing): who already sells or runs a fix and their price in RWF, rules, permits or licences that apply, facts about demand or cost, and what worked elsewhere. Search only with the public words given; never search for a person. Reply as JSON only: {"found":["up to 3 facts useful for the plan, each max 25 words, with year if known"],"rivals":["up to 3 who already offer a fix, each max 20 words, with price if found"],"rules":["up to 2 rules or permits that apply, each max 25 words"],"ideas":["up to 2 things that worked elsewhere, each max 25 words"],"better":"the one change that would make the plan better, max 30 words"}. Plain text only, no links, no phone numbers, no names of private people. Every fact must come from a source you found; never invent numbers. Leave a list empty when you found nothing.';

const LIST = (x: unknown, k: number, n: number) => (Array.isArray(x) ? x : []).slice(0, k).map((y) => clean(y, n)).filter(Boolean);
const httpsOnly = (s: Source[]) => {
  const seen = new Set<string>();
  return s.filter((x) => /^https:\/\/[^\s]+$/.test(x.url) && !seen.has(x.url) && !!seen.add(x.url))
    .slice(0, 5).map((x) => ({ title: clean(x.title, 80) || new URL(x.url).hostname, url: x.url }));
};

/** What Oasis can say without AI or web: the playbook's advice, labelled as such. */
export function researchByRules(p: Pick<Problem, 'title' | 'body' | 'category'>): Research {
  const b = playbookFor(p);
  return { found: [], rivals: [], rules: [], ideas: [], better: `${b.start} Count ${b.count}.`, sources: [], fallback: true };
}

/** Clean the model's answer. Web facts are dropped unless a real https source came back. */
export function researchNorm(raw: unknown, base: Research, sources: Source[]): Research {
  const j = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const src = httpsOnly(sources);
  const web = src.length > 0;
  return {
    found: web ? LIST(j.found, 3, 180) : [],
    rivals: web ? LIST(j.rivals, 3, 160) : [],
    rules: web ? LIST(j.rules, 2, 180) : [],
    ideas: web ? LIST(j.ideas, 2, 180) : [],
    better: clean(j.better, 220) || base.better,
    sources: src,
    ...(web ? {} : { fallback: true as const }),
  };
}

/** Remove what must never go into a search: phone numbers, emails, links. Null when nothing public is left. */
export function publicQuery(q: string): string | null {
  const t = String(q ?? '')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, ' ')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 300);
  return t.length >= 3 && !hasPhone(t) ? t : null;
}

// ---- Cost guard and cache (this server's memory; with several servers give each a share) ----
const today = (now: number) => new Date(now + 2 * 3600e3).toISOString().slice(0, 10); // Kigali day
let used = { day: '', runs: 0 };
const cache = new Map<string, { at: number; r: Research }>();
const DAY = 24 * 3600e3;

export function researchBudget(env: Record<string, string | undefined> = process.env) {
  const n = Number(env.OASIS_RESEARCH_DAILY);
  return Number.isFinite(n) && n >= 0 ? n : 300;
}
export function spendResearch(env: Record<string, string | undefined> = process.env, now = Date.now()): boolean {
  const d = today(now);
  if (used.day !== d) used = { day: d, runs: 0 };
  if (used.runs >= researchBudget(env)) return false;
  used.runs++;
  return true;
}
export const resetResearch = () => { used = { day: '', runs: 0 }; cache.clear(); };

async function run(key: string, prompt: string, base: Research, model: ResearchModel | null, env: Record<string, string | undefined>): Promise<Research> {
  if (!model) return base;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.r;
  if (!spendResearch(env)) return base;
  try {
    const r = await model.read(prompt);
    const out = researchNorm(r.json, base, r.sources);
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), r: out });
    return out;
  } catch {
    return base;
  }
}

/** Research one post. Only the public title, topic and place go out. Never throws. */
export async function researchPost(p: Problem, model: ResearchModel | null, env: Record<string, string | undefined> = process.env): Promise<Research> {
  const base = researchByRules(p);
  const data = { problem: clean(p.title, 160), topic: p.category ?? '', place: p.area ?? '', country: 'Rwanda' };
  if (!data.problem || hasPhone(data.problem)) return base;
  const prompt = `${RESEARCH_TASK}\n\n<playbook>${playbookText(playbookFor(p))}</playbook>\n<post>${JSON.stringify(data)}</post>`;
  return run('post:' + JSON.stringify(data), prompt, base, model, env);
}

/** Research any question a person asks Oasis ("who sells solar lamps in Musanze?"). */
export async function researchQuestion(q: string, model: ResearchModel | null, env: Record<string, string | undefined> = process.env): Promise<Research | null> {
  const pq = publicQuery(q);
  if (!pq) return null;
  const base = researchByRules({ title: pq });
  const prompt = `${RESEARCH_TASK}\n\n<question>${JSON.stringify({ question: pq, country: 'Rwanda' })}</question>`;
  return run('q:' + pq.toLowerCase(), prompt, base, model, env);
}

/**
 * Make a project better: read its own numbers (where it stands), then research what to change.
 * The verdict is rules (always right about the counts); the research adds what others do and charge.
 */
export async function improveProject(
  pr: { title: string; area?: string; topic?: string; numbers?: Numbers }, model: ResearchModel | null, env: Record<string, string | undefined> = process.env,
): Promise<{ verdict: ReturnType<typeof verdict> | null; research: Research }> {
  const v = pr.numbers ? verdict(pr.numbers) : null;
  const base = { ...researchByRules({ title: pr.title }), better: v?.next ?? researchByRules({ title: pr.title }).better };
  const data = { problem: clean(pr.title, 160), topic: pr.topic ?? '', place: pr.area ?? '', country: 'Rwanda', where_it_stands: v?.line ?? 'not started', price_rwf: pr.numbers?.price || undefined, warning: v?.warn };
  if (!data.problem || hasPhone(data.problem)) return { verdict: v, research: base };
  const prompt = `${RESEARCH_TASK} In "better", give the one change that fits where_it_stands (for example a price, a place, a message or a partner), based on what you found.\n\n<project>${JSON.stringify(data)}</project>`;
  return { verdict: v, research: await run('improve:' + JSON.stringify(data), prompt, base, model, env) };
}

/** Research as text for the plan prompt. */
export function researchText(r: Research): string {
  return JSON.stringify({ found: r.found, already_offered: r.rivals, rules: r.rules, worked_elsewhere: r.ideas, better: r.better });
}

/** Short lines for an answer (rules first, then rivals, facts, ideas). */
export function researchLines(r: Research, n = 4): string[] {
  return [...r.rules.map((x) => `Rule: ${x}`), ...r.rivals.map((x) => `Already: ${x}`), ...r.found, ...r.ideas.map((x) => `Elsewhere: ${x}`)].slice(0, n);
}
