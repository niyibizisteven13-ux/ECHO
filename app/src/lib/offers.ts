import type { Step, Terms } from '@/brain/deal';
import { emit } from './bus';

export type OfferKind = 'money' | 'skills' | 'tools' | 'mentor';
export const OFFER_LABEL: Record<OfferKind, string> = { money: 'Money', skills: 'My skills', tools: 'Tools or space', mentor: 'Mentoring' };

/**
 * An offer to back a pitch. Saved on this device only. Echo never holds or moves money.
 * A money offer carries the deal terms and the backer's own record of where it stands (`step`, `log`).
 */
export interface Offer { kind: OfferKind; amount?: number; note?: string; at: number; terms?: Terms; step?: Step; log?: Partial<Record<Step, number>> }

const KEY = (id: string) => `echo:offers:${id}`;

export function loadOffers(id: string): Offer[] {
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

const save = (id: string, list: Offer[]) => {
  try { localStorage.setItem(KEY(id), JSON.stringify(list.slice(-50))); } catch { /* ignore */ }
  emit();
};

export function addOffer(id: string, o: Offer) {
  save(id, [...loadOffers(id), o]);
}

/** The backer taps what happened. Each step keeps its date, so the record can be checked later. */
export function setOfferStep(id: string, at: number, step: Step, now: number) {
  save(id, loadOffers(id).map((o) => (o.at === at ? { ...o, step, log: { ...o.log, [step]: now } } : o)));
}

export const PITCH_WARNING = 'Tornship does not hold or move money, check returns or promise anything. Agree terms in writing first, and never send money to someone you have not met.';
