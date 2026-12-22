/**
 * The post being made, kept on this phone after every change, like an Instagram draft.
 * Leaving the screen never loses it; "Discard" or posting removes it.
 */
import type { Category } from './problems';
import type { OfferKind } from './offers';
import type { DealKind } from '@/brain/deal';
import type { Goal } from './actions';
import { NO_EDITS, type Edits } from './photoEdit';

export type Step = 'select' | 'edit' | 'share';
/** Photo (one or a collection), text card, a link from another app or a document, or a long article. */
export type Mode = 'photo' | 'text' | 'link' | 'article';

export interface Draft {
  v: 1;
  at: number;
  step: Step;
  mode: Mode;
  /** The picked photo, already shrunk and without EXIF (see media.ts). The first of `photos` when there are several. */
  photo: string | null;
  /** A photo collection in order (up to 10), like an Instagram carousel. */
  photos: string[];
  /** Link mode: the pasted link (video, post or document). */
  url: string;
  /** The link's real shape from the platform, when it says. */
  ratio?: number;
  /** A Pro posts under their name unless they turn it off. */
  asPro?: boolean;
  /** Article mode: the full text (## heading, - list). `text` is the title. */
  body: string;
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
  /** Pitch deal: what the backer gets back (brain/deal.ts). Empty: Oasis suggests from the stage. */
  deal?: DealKind | '';
  /** Loan months, or percent for a share of sales or of the business, as typed. */
  dealN?: string;
  /** What the poster wants: Act, Start, Invest or Report. Empty: Oasis picks. Invest turns on the pitch fields. */
  goal: Goal | '';
  /** "+": the poster's own choice, typed (goal is 'act' while it is set). */
  goalText: string;
  /** The "Tag people" box as typed (@names). */
  mentions: string;
  /** Links to documents that explain the project (PDF, Word, slides, Google Doc), up to 3. */
  docs: string[];
}

export const KEY = 'echo:draft:post';

export const emptyDraft = (now = Date.now()): Draft => ({
  v: 1, at: now, step: 'select', mode: 'photo', photo: null, photos: [], url: '', body: '', edits: NO_EDITS, bg: 0,
  text: '', area: '', saw: false, topic: '', credit: false, link: '', pitch: false, ask: '', uses: '', needs: ['money'], proof: '',
  goal: '', goalText: '', mentions: '', docs: [],
});

/** Worth keeping: a photo or some words. */
export const hasContent = (d: Draft) => !!d.photo || (d.photos?.length ?? 0) > 0 || d.text.trim().length > 0 || !!d.url?.trim() || !!d.body?.trim();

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
    try { store.setItem(KEY, JSON.stringify({ ...d, photo: null, photos: [], mode: d.mode === 'photo' && d.text.trim() ? 'text' : d.mode })); } catch { /* full */ }
    return false;
  }
}

export function clearDraft(store = ls()) {
  try { store?.removeItem(KEY); } catch { /* ignore */ }
}
