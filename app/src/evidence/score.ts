import type { Evidence, Origin, SolutionEvidence } from './types';

export const ORIGIN_LABEL: Record<Origin, string> = {
  direct: 'Direct experience',
  community: 'Community report',
  social: 'Social-media signal',
  journalism: 'Journalism',
  research: 'Research',
  organization: 'Organization challenge',
  update: 'Tornship project update',
};

const ORIGIN_BASE: Record<Origin, number> = { direct: 15, community: 8, social: 6, journalism: 14, research: 16, organization: 14, update: 12 };
const FREQ_BONUS = { daily: 20, weekly: 15, monthly: 8, rare: 2, unknown: 0 } as const;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Is the problem genuine? Rises with independent confirmations, interviews and sources. Open corrections lower it. */
export function problemConfidence(e: Evidence, origin: Origin): number {
  return clamp(ORIGIN_BASE[origin] + Math.min(35, e.affected) + Math.min(10, e.interviews * 2) + Math.min(10, e.sources * 5) - Math.min(20, e.corrections * 5));
}

/** Could solving it support a business? Needs willingness to pay, not only to talk. */
export function businessPotential(e: Evidence): number {
  const alt = e.alternative && /none|nothing|no way|discard|throw|walk|lose|waste/i.test(e.alternative) ? 10 : 0;
  return clamp(Math.min(40, e.wouldPay * 8) + Math.min(20, e.wouldTest * 4) + FREQ_BONUS[e.frequency] + (e.lossVerified ? 10 : 0) + alt);
}

/** Has a proposed solution worked? Only real behaviour counts: orders and payments, then repeat customers. */
export function solutionEvidence(s: SolutionEvidence): number {
  const talk = s.asked >= 5 ? Math.min(20, (s.yes / s.asked) * 30) : 0;
  return clamp(talk + Math.min(30, s.orders * 10) + Math.min(30, s.paid * 15) + Math.min(20, s.repeat * 10));
}

export type Status = 'REPORTED' | 'EARLY EVIDENCE' | 'CONFIRMED' | 'STRONG EVIDENCE';
export function statusOf(confidence: number): Status {
  return confidence >= 70 ? 'STRONG EVIDENCE' : confidence >= 55 ? 'CONFIRMED' : confidence >= 25 ? 'EARLY EVIDENCE' : 'REPORTED';
}

/** A community report keeps its label until affected people confirm it. */
export function effectiveOrigin(origin: Origin, e: Evidence): Origin | 'confirmed-community' {
  return origin === 'community' && e.affected >= 3 ? 'confirmed-community' : origin;
}
export const originText = (origin: Origin, e: Evidence) => (effectiveOrigin(origin, e) === 'confirmed-community' ? 'Community report · confirmed by affected people' : ORIGIN_LABEL[origin]);

export interface StopCall { stop: boolean; reason?: string }
/** Echo recommends stopping when the evidence says so. Preventing wasted effort is a good outcome. */
export function shouldStop(e: Evidence, s: SolutionEvidence, flags: { unsafe?: boolean; adequateExists?: boolean } = {}): StopCall {
  if (flags.unsafe) return { stop: true, reason: 'This looks unsafe or illegal, so Tornship will not support it.' };
  if (flags.adequateExists) return { stop: true, reason: 'A good solution already exists. Help people find it instead.' };
  if (e.interviews >= 5 && e.wouldPay === 0 && e.wouldTest < 2) return { stop: true, reason: 'Five interviews and nobody would test or pay. The need is not strong enough yet.' };
  if (s.asked >= 10 && s.yes === 0) return { stop: true, reason: 'Ten people were asked and nobody said yes. Try a different idea.' };
  return { stop: false };
}

export interface Rung { key: string; label: string; done: boolean }
/** The ladder of real progress, from report to growth. */
export function ladder(e: Evidence, s: SolutionEvidence): Rung[] {
  return [
    { key: 'reported', label: 'Problem reported', done: true },
    { key: 'confirmed', label: 'Independently confirmed', done: e.affected >= 5 },
    { key: 'interviewed', label: 'Customer interviewed', done: e.interviews >= 1 },
    { key: 'tested', label: 'Solution tested', done: s.asked >= 5 },
    { key: 'order', label: 'Order received', done: s.orders >= 1 },
    { key: 'paid', label: 'Payment confirmed', done: s.paid >= 1 },
    { key: 'repeat', label: 'Customer returns', done: s.repeat >= 1 },
    { key: 'grow', label: 'Business grows', done: s.paid >= 3 && s.repeat >= 2 },
  ];
}

export const nextRung = (e: Evidence, s: SolutionEvidence) => ladder(e, s).find((r) => !r.done);

/** Add one person's answers to the counts. Used by the "Add evidence" sheet. */
export interface MyAnswers { happens: boolean; frequency: Evidence['frequency']; alternative: string; wouldTest: boolean; wouldPay: boolean }
export function addAnswers(e: Evidence, a: MyAnswers): Evidence {
  if (!a.happens) return e;
  return {
    ...e,
    affected: e.affected + 1,
    interviews: e.interviews + 1,
    wouldTest: e.wouldTest + (a.wouldTest ? 1 : 0),
    wouldPay: e.wouldPay + (a.wouldPay ? 1 : 0),
    frequency: e.frequency === 'unknown' ? a.frequency : e.frequency,
    alternative: e.alternative || a.alternative.trim().slice(0, 140) || undefined,
  };
}
