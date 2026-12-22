import { playbookFor, playbookText } from './business';
import { kitFallback, kitNorm, problemModel } from './model';
import { repairKit } from './quality';
import type { Kit, Problem } from './types';

export const KIT_TASK =
  'Build a ready first plan for a first-time founder in Rwanda from this problem. Be specific, cheap and realistic. Reply as JSON only: {"who":"who has it, max 5 words","cope":"how they cope today, max 12 words","idea":{"title":"the cheapest first fix, max 8 words","how":"one short sentence on how to do it by hand first"},"name":"one short brandable word","price":number in RWF a customer would pay each time (0 if it is a community fix),"cost":number in RWF it costs you each time,"say":"a WhatsApp message under 40 words to send to 5 people who have this problem, ending with: Reply YES or NO","needs":["up to 3 first things to get"],"week":["exactly 3 short actions for the first 7 days, each starting Day X:"],"earn":"one sentence on how the person earns money from this, or says it is a community fix","risk":"the biggest risk in one sentence"}. Never put phone numbers in any field. Plain text, no markdown. Never promise profit or say guaranteed. Fit the plan to the kind of business in <playbook>: ideas are different, so use its unit, first customers and risk, and change them if the problem clearly needs something else.';

/** Anything that can answer a prompt with JSON. Real one calls Claude; tests use a mock. */
export interface JsonModel {
  json(input: string): Promise<unknown>;
}

/** Only public facts about the problem go to the model. Never phone numbers or private journey data. */
export function publicContext(p: Problem) {
  return { country: 'Rwanda', problem: p.title, details: (p.body ?? '').slice(0, 600), category: p.category ?? '', place: p.area ?? '' };
}

/** Extra rule when Oasis has already read the post's video: use what it found. */
export const VIDEO_RULE = 'The person posted a video. <video> holds what Oasis read about it (public facts only). Use it: who is in it, what it shows, what viewers said and what the research found (who already sells a fix, prices, rules), so the plan fits this exact problem and beats what exists. Set the price against the prices found. Never copy a claim that <video> marks as unchecked as if it were true.';

/** Build the Oasis plan. If the model is missing or fails, return the starter plan. `video` is what Oasis read from a posted video. */
export const RESEARCH_RULE = 'Oasis researched this problem on the web. <research> holds what it found with sources: who already offers a fix and their price, rules and permits, what worked elsewhere, and one change to do better. Use it so the plan beats what exists: set the price against the prices found, respect the rules, and put the better change into the idea or the first week. Never invent facts beyond it.';

export async function buildKit(p: Problem, model: JsonModel | null, video?: string, research?: string): Promise<Kit> {
  const m = problemModel(p);
  if (!model) return kitFallback(p, m);
  try {
    const raw = await model.json(`${KIT_TASK}${video ? ' ' + VIDEO_RULE : ''}${research ? ' ' + RESEARCH_RULE : ''}\n\n<playbook>${playbookText(playbookFor(p))}</playbook>\n<data>${JSON.stringify(publicContext(p))}</data>${video ? `\n<video>${video.slice(0, 4000)}</video>` : ''}${research ? `\n<research>${research.slice(0, 3000)}</research>` : ''}`);
    if (!raw || typeof raw !== 'object') return kitFallback(p, m);
    // Every AI plan is checked; anything broken (price far off, markdown, a promise, a phone) is replaced from the starter plan.
    return repairKit(kitNorm(raw, p, m), p, m).kit;
  } catch {
    return kitFallback(p, m);
  }
}
