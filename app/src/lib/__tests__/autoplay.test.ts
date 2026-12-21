import { describe, expect, it } from 'vitest';
import { autoplayAllowed, nextAutoplay } from '@/lib/autoplay';
import { canPreview, parseLink, playerCommand, playerSrc, previewSrc, staysInside } from '@/lib/embed';

describe('autoplay saves data', () => {
  it('never on Data Saver, slow networks or reduce motion', () => {
    expect(autoplayAllowed('auto', { effectiveType: '4g' }, false)).toBe(true);
    expect(autoplayAllowed('auto', undefined, false)).toBe(true);
    expect(autoplayAllowed('auto', { saveData: true, effectiveType: '4g' }, false)).toBe(false);
    expect(autoplayAllowed('auto', { effectiveType: '3g' }, false)).toBe(false);
    expect(autoplayAllowed('auto', { effectiveType: 'slow-2g' }, false)).toBe(false);
    expect(autoplayAllowed('auto', { effectiveType: '4g' }, true)).toBe(false);
  });
  it('Wi-Fi only and Off', () => {
    expect(autoplayAllowed('wifi', { type: 'cellular', effectiveType: '4g' }, false)).toBe(false);
    expect(autoplayAllowed('wifi', { type: 'wifi' }, false)).toBe(true);
    expect(autoplayAllowed('off', { type: 'wifi' }, false)).toBe(false);
    expect(nextAutoplay(nextAutoplay(nextAutoplay('auto')))).toBe('auto');
  });
});

describe('preview players', () => {
  const yt = parseLink('https://www.youtube.com/watch?v=abcDEF12345')!;
  const tt = parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!;
  it('YouTube and TikTok play muted previews; others do not', () => {
    expect(previewSrc(yt, true)).toBe('https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0&playsinline=1&enablejsapi=1&mute=1&autoplay=1&loop=1&playlist=abcDEF12345');
    expect(previewSrc(tt, false)).toContain('muted=1&autoplay=0');
    expect(canPreview(parseLink('https://www.instagram.com/p/C1abcDEF/')!)).toBe(false);
  });
  it('play and pause go only to the player\'s own site', () => {
    expect(playerCommand(yt, false)).toEqual({ origin: 'https://www.youtube-nocookie.com', data: '{"event":"command","func":"pauseVideo","args":[]}' });
    expect(playerCommand(tt, true)?.origin).toBe('https://www.tiktok.com');
  });
});

describe('TikTok stays inside Echo', () => {
  const tt = parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!;
  it('loops (no TikTok end screen), hides caption and music links, and is marked to stay inside', () => {
    for (const src of [playerSrc(tt)!, previewSrc(tt, true)!]) {
      expect(src).toContain('loop=1');
      expect(src).toContain('description=0');
      expect(src).toContain('music_info=0');
      expect(src.match(/loop=/g)).toHaveLength(1);
    }
    expect(staysInside(tt)).toBe(true);
    expect(staysInside(parseLink('https://www.youtube.com/watch?v=abcDEF12345')!)).toBe(false);
  });
});
