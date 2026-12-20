import { describe, expect, it, vi } from 'vitest';
import { parseLink } from '@/lib/embed';
import { clean, fetchInfo, oembedUrl, readInfo } from '@/lib/oembed';

describe('title from the platform', () => {
  it('asks each platform\'s official oEmbed with only the public link', () => {
    expect(oembedUrl(parseLink('https://youtu.be/abcDEF12345')!)).toBe('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=abcDEF12345'));
    expect(oembedUrl(parseLink('https://www.tiktok.com/@a/video/7351234567890123456')!)).toContain('https://www.tiktok.com/oembed?url=');
    expect(oembedUrl(parseLink('https://www.instagram.com/reel/C1a2b3/')!)).toContain('https://graph.facebook.com/v25.0/instagram_oembed?');
    expect(oembedUrl(parseLink('https://x.com/a/status/1790000000000000000')!)).toContain('https://publish.twitter.com/oembed?');
  });

  it('keeps plain text only: no HTML, links, handles, phone numbers or emails', () => {
    expect(clean('<b>Clay pot</b> cooler &amp; more https://bit.ly/x #fresh @me call 0788 123 456 a@b.rw', 120)).toBe('Clay pot cooler & more call');
    expect(clean('x'.repeat(10) + ' ' + 'y'.repeat(200), 30).endsWith('…')).toBe(true);
    expect(clean(42, 10)).toBe('');
  });

  it('reads X posts from their words, and keeps only https pictures', () => {
    const e = parseLink('https://x.com/a/status/1790000000000000000')!;
    expect(readInfo(e, { html: '<blockquote><p lang="en">Fuel is up again in Kigali <a href="https://t.co/x">pic</a></p>— A</blockquote>', author_name: 'A' }).title).toBe('Fuel is up again in Kigali pic');
    expect(readInfo(parseLink('https://youtu.be/abcDEF12345')!, { title: 'T', thumbnail_url: 'http://x' }).thumb).toBeUndefined();
  });

  it('gives nothing back when the platform does not answer', async () => {
    const f = vi.fn().mockRejectedValue(new Error('offline'));
    expect(await fetchInfo('https://youtu.be/zzzDEF12345', f as unknown as typeof fetch)).toBeNull();
    expect(await fetchInfo('https://evil.com/x', f as unknown as typeof fetch)).toBeNull();
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ title: 'How a clay pot keeps tomatoes fresh', author_name: 'Huye Market' }) });
    expect(await fetchInfo('https://youtu.be/okkDEF12345', ok as unknown as typeof fetch)).toEqual({ title: 'How a clay pot keeps tomatoes fresh', author: 'Huye Market', thumb: undefined });
  });
});
