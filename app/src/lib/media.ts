/**
 * Pictures for posts, kept on this phone only (no server yet).
 * A photo is redrawn on a canvas before it is saved: that shrinks it and drops the hidden data
 * cameras add (EXIF, including GPS location).
 */
import type { Embed } from './embed';
import type { DocLink } from './doc';

/** A photo, a text card, or a link from another app shown in that app's own player. */
export type Media =
  /** One photo. `ratio` is its width over height, so the feed keeps its shape (4:5 to 1.91:1) without a jump. */
  | { kind: 'photo'; ratio?: number }
  /** A collection of photos (2 to 10), swiped like an Instagram carousel. `ratio` is the first photo's shape. */
  | { kind: 'photos'; n: number; ratio: number }
  | { kind: 'text'; bg: number }
  | { kind: 'embed'; embed: Embed }
  | { kind: 'doc'; doc: DocLink }
  /** A long article: the post's title plus this body, shown in full. */
  | { kind: 'article'; body: string };

export const MAX_PHOTOS = 10;
const PKEY = (id: string, i: number) => `echo:img:${id}#${i}`;
export function savePhotos(id: string, list: string[]): boolean {
  try { list.slice(0, MAX_PHOTOS).forEach((p, i) => localStorage.setItem(PKEY(id, i), p)); return true; } catch { return false; }
}
export function loadPhotos(id: string, n: number): string[] {
  const out: string[] = [];
  try { for (let i = 0; i < n; i++) { const p = localStorage.getItem(PKEY(id, i)); if (p) out.push(p); } } catch { /* ignore */ }
  return out;
}

export const CARD_BG = [1, 2, 3, 4] as const;
const ci = (bg: number) => ((Math.abs(bg) % 4) + 4) % 4;
export const cardVar = (bg: number) => `var(--card-${ci(bg) + 1})`;
/** Text colour on a card: black on the white card, white on the others. */
export const cardInk = (bg: number) => (ci(bg) === 3 ? 'var(--scene-ink)' : 'var(--scene-text)');

const KEY = (id: string) => `echo:img:${id}`;
export const MAX_SIDE = 900;

/** The size to draw at so the longest side is at most `max`. */
export function fitSize(w: number, h: number, max = MAX_SIDE): { w: number; h: number } {
  const k = Math.min(1, max / Math.max(w, h, 1));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

/** Read a picked file into a small JPEG data URL with no EXIF. Browser only. */
export async function shrinkPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Pick a photo.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read the photo.')); i.src = url; });
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.72);
  } finally { URL.revokeObjectURL(url); }
}

/**
 * A profile picture or cover: centre-cropped to exactly w × h, redrawn as a JPEG (no EXIF, no GPS). Browser only.
 * Pure part (where to crop) is `coverCrop`, so it can be tested.
 */
export function coverCrop(sw: number, sh: number, w: number, h: number): { x: number; y: number; cw: number; ch: number } {
  const k = Math.max(w / sw, h / sh);
  const cw = Math.round(w / k), ch = Math.round(h / k);
  return { x: Math.round((sw - cw) / 2), y: Math.round((sh - ch) / 2), cw, ch };
}
export async function cropPhoto(file: File, w: number, h: number): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Pick a photo.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read the photo.')); i.src = url; });
    const { x, y, cw, ch } = coverCrop(img.naturalWidth, img.naturalHeight, w, h);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(img, x, y, cw, ch, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

export function savePhoto(id: string, dataUrl: string): boolean {
  try { localStorage.setItem(KEY(id), dataUrl); return true; } catch { return false; }
}
export function loadPhoto(id: string): string | null {
  try { return localStorage.getItem(KEY(id)); } catch { return null; }
}
export function deletePhoto(id: string) {
  try { localStorage.removeItem(KEY(id)); } catch { /* ignore */ }
}
