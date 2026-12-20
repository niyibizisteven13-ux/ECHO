import { describe, expect, it } from 'vitest';
import { applyTone, cropRect, cssFilter, NO_EDITS, panBy, toneOf } from '../photoEdit';
import { clearDraft, emptyDraft, KEY, loadDraft, saveDraft } from '../draft';

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m };
};

describe('crop like Instagram', () => {
  it('square crop of a wide photo keeps the middle', () => {
    expect(cropRect(1000, 500, { aspect: 'square', zoom: 1, x: 0, y: 0 })).toEqual({ sx: 250, sy: 0, sw: 500, sh: 500 });
  });
  it('portrait crop is 4:5 and moves to the edge', () => {
    const r = cropRect(1000, 1000, { aspect: 'portrait', zoom: 1, x: 0, y: 1 });
    expect(r.sw / r.sh).toBeCloseTo(0.8);
    expect(r.sx).toBe(100);
    expect(r.sy).toBe(0);
    const left = cropRect(1000, 500, { aspect: 'square', zoom: 1, x: -1, y: 0 });
    expect(left.sx).toBe(0);
  });
  it('original keeps the whole photo; zoom shrinks the crop', () => {
    expect(cropRect(800, 600, { aspect: 'original', zoom: 1, x: 0, y: 0 })).toEqual({ sx: 0, sy: 0, sw: 800, sh: 600 });
    const z = cropRect(800, 600, { aspect: 'original', zoom: 2, x: 0, y: 0 });
    expect([z.sw, z.sh, z.sx, z.sy]).toEqual([400, 300, 200, 150]);
  });
  it('dragging right shows more of the left, and stops at the edge', () => {
    const p = panBy({ ...NO_EDITS }, 1000, 500, 100, 0, 500);
    expect(p.x).toBeLessThan(0);
    expect(panBy({ ...NO_EDITS }, 1000, 500, 99999, 0, 500).x).toBe(-1);
    expect(panBy({ ...NO_EDITS }, 1000, 500, 0, 50, 500).y).toBe(0);
  });
});

describe('filters', () => {
  it('Normal changes nothing', () => {
    expect(cssFilter(NO_EDITS)).toBe('none');
    const px = new Uint8ClampedArray([10, 120, 250, 255]);
    applyTone(px, toneOf(NO_EDITS));
    expect([...px]).toEqual([10, 120, 250, 255]);
  });
  it('Mono makes grey, the preview says the same', () => {
    expect(cssFilter({ filter: 'mono', light: 0, contrast: 0 })).toBe('contrast(1.1) saturate(0)');
    const px = new Uint8ClampedArray([200, 40, 40, 255]);
    applyTone(px, toneOf({ filter: 'mono', light: 0, contrast: 0 }));
    expect(px[0]).toBe(px[1]);
    expect(px[1]).toBe(px[2]);
    expect(px[3]).toBe(255);
  });
  it('Light slider brightens', () => {
    const t = toneOf({ filter: 'normal', light: 20, contrast: 0 });
    expect(t.b).toBe(1.2);
    const px = new Uint8ClampedArray([100, 100, 100, 255]);
    applyTone(px, t);
    expect(px[0]).toBe(120);
  });
});

describe('draft', () => {
  it('keeps the post after leaving and drops it on discard', () => {
    const s = mem();
    expect(loadDraft(s)).toBeNull();
    saveDraft({ ...emptyDraft(1), mode: 'text', text: 'Bus is full', step: 'share' }, s);
    const d = loadDraft(s);
    expect(d?.text).toBe('Bus is full');
    expect(d?.step).toBe('share');
    expect(d?.edits).toEqual(NO_EDITS);
    clearDraft(s);
    expect(loadDraft(s)).toBeNull();
  });
  it('an empty post is not a draft', () => {
    const s = mem();
    saveDraft({ ...emptyDraft(1), text: 'x' }, s);
    saveDraft(emptyDraft(2), s);
    expect(s.m.has(KEY)).toBe(false);
  });
  it('if the phone is full, keeps the words', () => {
    const s = mem();
    const full = { ...s, setItem: (k: string, v: string) => { if (v.includes('data:image')) throw new Error('quota'); s.setItem(k, v); } };
    expect(saveDraft({ ...emptyDraft(1), photo: 'data:image/jpeg;base64,AAAA', text: 'Road floods' }, full)).toBe(false);
    expect(loadDraft(s)?.text).toBe('Road floods');
    expect(loadDraft(s)?.photo).toBeNull();
  });
});
