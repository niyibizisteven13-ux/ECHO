import { describe, expect, it } from 'vitest';
import { autoplayAllowed, nextAutoplay } from '@/lib/autoplay';
import { canPreview, parseLink, playerCommand, playerSrc, previewSrc, readPlayerMessage, soundCommand, staysInside, fillsCard, coverSrc, readInstagramHeight } from '@/lib/embed';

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

describe('TikTok in the feed looks like Instagram', () => {
  const tt = parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!;
  it('the feed preview hides TikTok buttons, bar and menu; the full player keeps them', () => {
    expect(previewSrc(tt, true)).toContain('controls=0');
    expect(previewSrc(tt, true)).toContain('native_context_menu=0');
    expect(playerSrc(tt)).not.toContain('controls=0');
  });
  it('reads the player messages only from TikTok', () => {
    const msg = (type: string, value: unknown = null) => ({ 'x-tiktok-player': true, type, value });
    expect(readPlayerMessage('https://www.tiktok.com', msg('onPlayerReady'))).toEqual({ type: 'ready' });
    expect(readPlayerMessage('https://www.tiktok.com', JSON.stringify(msg('onPlayerError', { errorCode: 2005 })))).toEqual({ type: 'error', code: 2005 });
    expect(readPlayerMessage('https://www.tiktok.com', msg('onStateChange', 1))).toEqual({ type: 'state', playing: true });
    expect(readPlayerMessage('https://www.tiktok.com', msg('onStateChange', 2))).toEqual({ type: 'state', playing: false });
    expect(readPlayerMessage('https://www.tiktok.com', msg('onMute', false))).toEqual({ type: 'mute', muted: false });
    expect(readPlayerMessage('https://www.tiktok.com', msg('onPlayerError'))).toEqual({ type: 'error' });
    expect(readPlayerMessage('https://evil.example', msg('onPlayerError'))).toBeNull();
    expect(readPlayerMessage('https://www.tiktok.com', { type: 'onPlayerError' })).toBeNull();
    expect(readPlayerMessage('https://www.tiktok.com', 'not json')).toBeNull();
  });
  it('turns sound on and off with TikTok\'s own messages', () => {
    expect(soundCommand(true).data).toEqual({ type: 'unMute', value: null, 'x-tiktok-player': true });
    expect((soundCommand(false).data as { type: string }).type).toBe('mute');
    // YouTube: the same tap, sent through YouTube's own player API.
    const y = soundCommand(true, 'youtube');
    expect(y.origin).toBe('https://www.youtube-nocookie.com');
    expect(JSON.parse(y.data as string)).toEqual({ event: 'command', func: 'unMute', args: [] });
    expect(JSON.parse(soundCommand(false, 'youtube').data as string).func).toBe('mute');
  });
});

describe('a tall TikTok fills its feed card', () => {
  it('9:16 TikToks fill a 4:5 card; square ones and YouTube keep their shape', () => {
    expect(fillsCard(parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!)).toBe(true);
    expect(fillsCard({ ...parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!, ratio: 1 })).toBe(false);
    expect(fillsCard(parseLink('https://www.youtube.com/shorts/abcDEF12345')!)).toBe(false);
  });
});

describe('a TikTok cover in Discover', () => {
  it('is TikTok\'s own player, still, silent and without buttons; other platforms keep their still', () => {
    const src = coverSrc(parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!)!;
    for (const p of ['autoplay=0', 'muted=1', 'controls=0', 'loop=1']) expect(src).toContain(p);
    expect(coverSrc(parseLink('https://www.youtube.com/watch?v=abcDEF12345')!)).toBeNull();
  });
});

describe('Instagram says when its post loaded', () => {
  it('reads only Instagram\'s MEASURE message, with a sane height', () => {
    expect(readInstagramHeight('https://www.instagram.com', JSON.stringify({ type: 'MEASURE', details: { height: 812.4 } }))).toBe(812);
    expect(readInstagramHeight('https://www.instagram.com', { type: 'MEASURE', details: { height: 600 } })).toBe(600);
    expect(readInstagramHeight('https://evil.example', { type: 'MEASURE', details: { height: 600 } })).toBeNull();
    expect(readInstagramHeight('https://www.instagram.com', { type: 'MEASURE', details: { height: 0 } })).toBeNull();
    expect(readInstagramHeight('https://www.instagram.com', 'nope')).toBeNull();
  });
});
