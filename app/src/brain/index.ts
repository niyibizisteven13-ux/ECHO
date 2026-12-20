/** Oasis, the brain. One module used by every door: web app, WhatsApp webhook, Claude Code plugin. */
import { buildCoach, type CoachContext } from './coach';
import { buildKit, type JsonModel } from './oasis';
import { triage } from './triage';
import type { Problem } from './types';

export function oasis(model: JsonModel | null) {
  return {
    triage,
    /** Triage first; only a clean problem reaches the plan builder. */
    async plan(p: Problem) {
      const t = triage(p);
      if (!t.ok) return { triage: t, kit: null };
      return { triage: t, kit: await buildKit(t.problem, model) };
    },
    async coach(p: Problem, c: CoachContext) {
      const t = triage(p);
      return buildCoach(t.problem, c, model);
    },
  };
}

export { triage, PATH_LABEL, type Path, type Triage } from './triage';
export { coachRules, buildCoach, STAGE, type Coach, type CoachContext } from './coach';
export { buildKit, type JsonModel } from './oasis';
export { runAgent, agentRules, type AgentModel } from './agent/agent';
export { TOOLS } from './agent/tools';
export { PLATFORM, SCREENS } from './agent/platform';
