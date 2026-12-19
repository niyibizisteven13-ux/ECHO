/**
 * Edit a photo like Instagram before posting: crop (square, portrait, original), zoom, move, turn,
 * a filter and two sliders. The same numbers drive the live preview (a CSS filter) and the saved photo
 * (pixels redrawn on a canvas), so what the person sees is what is posted.
 */
import { fitSize, MAX_SIDE } from './media';

export type Aspect = 'square' | 'portrait' | 'original';
export type FilterId = 'normal' | 'clear' | 'bright' | 'bold' | 'soft' | 'warm' | 'mono' | 'noir';

export interface Edits {
  aspect: Aspect;
  /** 1 to 3. */
  zoom: number;
  /** Where the crop sits, -1 (left/top) to 1 (right/bottom). */
  x: number;
  y: number;
  /** Quarter turns clockwise. */
  rot: 0 | 1 | 2 | 3;
  filter: FilterId;
  /** -50 to 50. */
  light: number;
  contrast: number;
}

export const NO_EDITS: Edits = { aspect: 'square', zoom: 1, x: 0, y: 0, rot: 0, filter: 'normal', light: 0, contrast: 0 };

export const ASPECTS: Array<{ id: Aspect; label: string }> = [
  { id: 'square', label: 'Square' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'original', label: 'Original' },
];

interface Tone { b?: number; c?: number; s?: number; sepia?: number }
export const FILTERS: Array<{ id: FilterId; label: string; tone: Tone }> = [
  { id: 'normal', label: 'Normal', tone: {} },
  { id: 'clear', label: 'Clear', tone: { c: 1.12, s: 1.15 } },
  { id: 'bright', label: 'Bright', tone: { b: 1.15, c: 1.05 } },
  { id: 'bold', label: 'Bold', tone: { c: 1.35, s: 1.2 } },
  { id: 'soft', label: 'Soft', tone: { b: 1.08, c: 0.85, s: 0.85 } },
  { id: 'warm', label: 'Warm', tone: { sepia: 0.25, s: 1.1 } },
  { id: 'mono', label: 'Mono', tone: { s: 0, c: 1.1 } },
  { id: 'noir', label: 'Noir', tone: { b: 0.95, c: 1.4, s: 0 } },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 1000) / 1000;

/** The four numbers a filter plus the sliders come to. */
export function toneOf(e: Pick<Edits, 'filter' | 'light' | 'contrast'>): Required<Tone> {
  const t = FILTERS.find((f) => f.id === e.filter)?.tone ?? {};
  return {
    b: r2((t.b ?? 1) * (1 + clamp(e.light, -50, 50) / 100)),
    c: r2((t.c ?? 1) * (1 + clamp(e.contrast, -50, 50) / 100)),
    s: t.s ?? 1,
    sepia: t.sepia ?? 0,
  };
}

/** The live preview: a CSS filter, in the same order the pixels are changed. */
export function cssFilter(e: Pick<Edits, 'filter' | 'light' | 'contrast'>): string {
  const t = toneOf(e);
  const parts: string[] = [];
  if (t.b !== 1) parts.push(`brightness(${t.b})`);
  if (t.c !== 1) parts.push(`contrast(${t.c})`);
  if (t.s !== 1) parts.push(`saturate(${t.s})`);
  if (t.sepia) parts.push(`sepia(${t.sepia})`);
  return parts.join(' ') || 'none';
}

/** Change RGBA pixels in place with the CSS filter formulas (Filter Effects spec). */
export function applyTone(px: Uint8ClampedArray, t: Required<Tone>): void {
  const { b, c, s, sepia: a } = t;
  const k = 1 - a;
  const c8 = (v: number) => clamp(v, 0, 255);
  for (let i = 0; i < px.length; i += 4) {
    let R = px[i], G = px[i + 1], B = px[i + 2];
    if (b !== 1) { R = c8(R * b); G = c8(G * b); B = c8(B * b); }
    if (c !== 1) { R = c8((R - 127.5) * c + 127.5); G = c8((G - 127.5) * c + 127.5); B = c8((B - 127.5) * c + 127.5); }
    if (s !== 1) {
      const [r, g, bl] = [R, G, B];
      R = c8((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * bl);
      G = c8((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * bl);
      B = c8((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * bl);
    }
    if (a) {
      const [r, g, bl] = [R, G, B];
      R = c8((0.393 + 0.607 * k) * r + (0.769 - 0.769 * k) * g + (0.189 - 0.189 * k) * bl);
      G = c8((0.349 - 0.349 * k) * r + (0.686 + 0.314 * k) * g + (0.168 - 0.168 * k) * bl);
      B = c8((0.272 - 0.272 * k) * r + (0.534 - 0.534 * k) * g + (0.131 + 0.869 * k) * bl);
    }
    px[i] = R; px[i + 1] = G; px[i + 2] = B;
  }
}

/** Width over height of the crop. */
export function ratioOf(aspect: Aspect, w: number, h: number): number {
  return aspect === 'square' ? 1 : aspect === 'portrait' ? 4 / 5 : w / Math.max(h, 1);
}

/** The part of a w x h picture (already turned) that the crop keeps. */
export function cropRect(w: number, h: number, e: Pick<Edits, 'aspect' | 'zoom' | 'x' | 'y'>) {
  const r = ratioOf(e.aspect, w, h);
  const [bw, bh] = w / h > r ? [h * r, h] : [w, w / r];
  const z = clamp(e.zoom, 1, 3);
  const sw = bw / z, sh = bh / z;
  const cx = w / 2 + clamp(e.x, -1, 1) * (w - sw) / 2;
  const cy = h / 2 + clamp(e.y, -1, 1) * (h - sh) / 2;
  return { sx: cx - sw / 2, sy: cy - sh / 2, sw, sh };
}

/** Move the crop by a drag of dx, dy screen pixels on a preview that is `view` pixels wide. */
export function panBy(e: Edits, w: number, h: number, dx: number, dy: number, view: number): Pick<Edits, 'x' | 'y'> {
  const { sw, sh } = cropRect(w, h, e);
  const k = sw / Math.max(view, 1);
  const nx = w > sw ? e.x - (dx * k) / ((w - sw) / 2) : 0;
  const ny = h > sh ? e.y - (dy * k) / ((h - sh) / 2) : 0;
  return { x: clamp(nx, -1, 1), y: clamp(ny, -1, 1) };
}

/** The photo turned by quarter turns, on a canvas. Browser only. */
function turned(img: HTMLCanvasElement, rot: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const side = rot % 2 === 1;
  c.width = side ? img.height : img.width;
  c.height = side ? img.width : img.height;
  const g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((rot * Math.PI) / 2);
  g.drawImage(img, -img.width / 2, -img.height / 2);
  return c;
}

/**
 * Draw the crop onto `out`. With `bake`, the filter is written into the pixels (for saving);
 * without it the caller shows the filter with CSS (fast, for the preview).
 */
export function drawEdited(img: HTMLImageElement, e: Edits, out: HTMLCanvasElement, max = MAX_SIDE, bake = false): void {
  const src = e.rot ? turned(asSized(img), e.rot) : null;
  const w = src ? src.width : img.naturalWidth, h = src ? src.height : img.naturalHeight;
  const { sx, sy, sw, sh } = cropRect(w, h, e);
  const size = fitSize(sw, sh, max);
  out.width = Math.max(1, size.w); out.height = Math.max(1, size.h);
  const g = out.getContext('2d')!;
  g.drawImage(src ?? img, sx, sy, sw, sh, 0, 0, out.width, out.height);
  if (bake && cssFilter(e) !== 'none') {
    const d = g.getImageData(0, 0, out.width, out.height);
    applyTone(d.data, toneOf(e));
    g.putImageData(d, 0, 0);
  }
}

function asSized(img: HTMLImageElement) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d')!.drawImage(img, 0, 0);
  return c;
}

/** The finished photo as a small JPEG data URL (no EXIF: it is redrawn). Browser only. */
export function bakePhoto(img: HTMLImageElement, e: Edits): string {
  const c = document.createElement('canvas');
  drawEdited(img, e, c, MAX_SIDE, true);
  return c.toDataURL('image/jpeg', 0.8);
}

/** Load a data URL into an image. Browser only. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read the photo.')); i.src = src; });
}
