import { describe, expect, it } from 'vitest';
import { autoplayAllowed, nextAutoplay } from '@/lib/autoplay';
import { canPreview, parseLink, playerCommand, previewSrc } from '@/lib/embed';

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
