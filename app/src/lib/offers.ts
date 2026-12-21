import { emit } from './bus';

export type OfferKind = 'money' | 'skills' | 'tools' | 'mentor';
export const OFFER_LABEL: Record<OfferKind, string> = { money: 'Money', skills: 'My skills', tools: 'Tools or space', mentor: 'Mentoring' };

/** An offer to back a pitch. Saved on this device only. Echo never holds or moves money. */
export interface Offer { kind: OfferKind; amount?: number; note?: string; at: number }

const KEY = (id: string) => `echo:offers:${id}`;

export function loadOffers(id: string): Offer[] {
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

export function addOffer(id: string, o: Offer) {
  try { localStorage.setItem(KEY(id), JSON.stringify([...loadOffers(id), o].slice(-50))); } catch { /* ignore */ }
  emit();
}

export const PITCH_WARNING = 'Tornship does not hold or move money, check returns or promise anything. Agree terms in writing first, and never send money to someone you have not met.';
