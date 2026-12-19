/**
 * The post being made, kept on this phone after every change, like an Instagram draft.
 * Leaving the screen never loses it; "Discard" or posting removes it.
 */
import type { Category } from './problems';
import type { OfferKind } from './offers';
import { NO_EDITS, type Edits } from './photoEdit';

export type Step = 'select' | 'edit' | 'share';
export type Mode = 'photo' | 'text';

export interface Draft {
  v: 1;
  at: number;
  step: Step;
  mode: Mode;
  /** The picked photo, already shrunk and without EXIF (see media.ts). */
  photo: string | null;
  edits: Edits;
  bg: number;
  text: string;
  area: string;
  saw: boolean;
  /** Topic the person chose. Empty: Oasis picks it from the words. */
  topic: Category | '';
  credit: boolean;
  link: string;
  pitch: boolean;
  ask: string;
  uses: string;
  needs: OfferKind[];
  proof: string;
}

export const KEY = 'echo:draft:post';

export const emptyDraft = (now = Date.now()): Draft => ({
  v: 1, at: now, step: 'select', mode: 'photo', photo: null, edits: NO_EDITS, bg: 0,
  text: '', area: '', saw: false, topic: '', credit: false, link: '', pitch: false, ask: '', uses: '', needs: ['money'], proof: '',
});

/** Worth keeping: a photo or some words. */
export const hasContent = (d: Draft) => !!d.photo || d.text.trim().length > 0;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const ls = (): Store | null => (typeof localStorage === 'undefined' ? null : localStorage);

export function loadDraft(store = ls()): Draft | null {
  try {
    const d = JSON.parse(store?.getItem(KEY) ?? 'null') as Partial<Draft> | null;
    if (!d || d.v !== 1) return null;
    const full = { ...emptyDraft(d.at), ...d, edits: { ...NO_EDITS, ...d.edits } } as Draft;
    return hasContent(full) ? full : null;
  } catch { return null; }
}

/** Saves the draft; if the phone is full, keeps the words without the photo. */
export function saveDraft(d: Draft, store = ls()): boolean {
  if (!store) return false;
  if (!hasContent(d)) { store.removeItem(KEY); return true; }
  try { store.setItem(KEY, JSON.stringify(d)); return true; } catch {
    try { store.setItem(KEY, JSON.stringify({ ...d, photo: null, mode: d.text.trim() ? 'text' : d.mode })); } catch { /* full */ }
    return false;
  }
}

export function clearDraft(store = ls()) {
  try { store?.removeItem(KEY); } catch { /* ignore */ }
}
