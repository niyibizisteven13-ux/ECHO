/**
 * Which Claude model Oasis uses (owner, 22 Dec 2026: Claude Haiku 5.5 for everything, fast and low cost).
 * Each job can still be set on the server: OASIS_MODEL (plans), OASIS_AGENT_MODEL (the agent),
 * OASIS_RESEARCH_MODEL (web research and video reading).
 */
export const OASIS_DEFAULT_MODEL = 'claude-haiku-5-5';

type Env = Record<string, string | undefined>;
export const planModel = (env: Env = process.env) => env.OASIS_MODEL || OASIS_DEFAULT_MODEL;
export const agentModelId = (env: Env = process.env) => env.OASIS_AGENT_MODEL || OASIS_DEFAULT_MODEL;
export const researchModelId = (env: Env = process.env) => env.OASIS_RESEARCH_MODEL || OASIS_DEFAULT_MODEL;

/**
 * Server-side refusal fallback. Haiku has none: sending `fallbacks` to it keeps a refusal refused (or 400s with a
 * list), so it is left out and the refusal is handled in our code. Larger models get the default fallback.
 */
export function fallbackFor(model: string): { betas?: ['server-side-fallback-2026-07-01']; fallbacks?: 'default' } {
  return /haiku/.test(model) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
}
