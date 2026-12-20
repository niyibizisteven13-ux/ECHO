import { describe, expect, it } from 'vitest';
import { aspectOf, parseLink, playerSrc } from '@/lib/embed';
import { checkLink, makeLinkPost } from '@/pro/post';

const src = (u: string) => { const e = parseLink(u); return e ? playerSrc(e) : null; };

describe('links from other apps', () => {
  it('reads YouTube videos and Shorts and plays them in YouTube\'s own player', () => {
    expect(src('https://www.youtube.com/watch?v=abcDEF12345&t=30s')).toBe('https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0&playsinline=1');
    expect(src('https://youtu.be/abcDEF12345?si=x')).toContain('/embed/abcDEF12345');
    expect(src('https://m.youtube.com/watch?v=abcDEF12345')).toContain('/embed/abcDEF12345');
    const s = parseLink('https://youtube.com/shorts/abcDEF12345')!;
    expect(s.shape).toBe('tall');
    expect(aspectOf(s)).toBe('9 / 16');
    expect(aspectOf(parseLink('https://youtu.be/abcDEF12345')!)).toBe('16 / 9');
  });

  it('reads TikTok, Instagram, Facebook, X and Threads', () => {
    expect(src('https://www.tiktok.com/@kigali.food/video/7351234567890123456?lang=en')).toBe('https://www.tiktok.com/player/v1/7351234567890123456?rel=0');
    expect(src('https://www.instagram.com/p/C1a2b3c4d5/?igsh=x')).toBe('https://www.instagram.com/p/C1a2b3c4d5/embed/');
    expect(src('https://www.instagram.com/reel/C1a2b3c4d5/')).toBe('https://www.instagram.com/reel/C1a2b3c4d5/embed/');
    expect(parseLink('https://www.instagram.com/reels/C1a2b3c4d5/')!.shape).toBe('tall');
    expect(src('https://www.facebook.com/watch/?v=1234567890')).toBe('https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/watch/?v=1234567890') + '&show_text=false');
    expect(src('https://www.facebook.com/RwandaGov/posts/pfbid0abc')).toContain('/plugins/post.php?href=');
    expect(parseLink('https://www.facebook.com/reel/1234567890')!.shape).toBe('tall');
    expect(src('https://x.com/someone/status/1790000000000000000')).toBe('https://platform.twitter.com/embed/Tweet.html?id=1790000000000000000&dnt=true');
    expect(src('https://twitter.com/someone/status/1790000000000000000?s=20')).toContain('id=1790000000000000000');
    expect(src('https://www.threads.net/@someone/post/C9xYz')).toBe('https://www.threads.com/@someone/post/C9xYz/embed');
  });

  it('refuses anything else', () => {
    for (const bad of [
      'http://www.youtube.com/watch?v=abcDEF12345', // not https
      'https://evil.com/watch?v=abcDEF12345',
      'https://youtube.com.evil.com/watch?v=abcDEF12345',
      'https://user:pw@youtube.com/watch?v=abcDEF12345',
      'https://www.youtube.com/watch?v=<script>',
      'https://www.youtube.com/@channel',
      'https://www.instagram.com/someone/',
      'https://x.com/someone',
      'javascript:alert(1)',
      'not a link',
    ]) expect(parseLink(bad), bad).toBeNull();
  });

  it('rebuilds the player address, so a stored embed cannot point the frame elsewhere', () => {
    expect(playerSrc({ platform: 'youtube', id: '../../x?y', url: '', shape: 'wide' })).toBeNull();
    expect(playerSrc({ platform: 'facebook', id: '1', url: '', shape: 'wide', extra: 'https://evil.com/x' })).toBeNull();
    expect(playerSrc({ platform: 'threads', id: 'C9', url: '', shape: 'post', extra: 'a/../../b' })).toBeNull();
  });
});

describe('dashboard post', () => {
  const me = { name: 'Aline M.', verified: true };
  const d = { link: 'https://youtu.be/abcDEF12345', title: 'How we keep tomatoes fresh without power', text: 'A clay pot cooler from Huye market.', area: 'Huye', topic: '' as const };

  it('makes a feed post in the platform player, credited and topic picked by Oasis', () => {
    const r = makeLinkPost(d, me, 1000);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.post.media).toEqual({ kind: 'embed', embed: expect.objectContaining({ platform: 'youtube', id: 'abcDEF12345' }) });
    expect(r.post.source).toEqual({ name: 'Aline M.', url: 'https://www.youtube.com/watch?v=abcDEF12345', verified: true, contributor: true });
    expect(r.post.category).toBe('food');
    expect(r.post.evidence?.affected).toBe(0);
  });

  it('keeps the topic the contributor chose', () => {
    const r = makeLinkPost({ ...d, topic: 'energy' }, me);
    expect(r.ok && r.post.category).toBe('energy');
  });

  it('blocks phone numbers and emails, and says which field', () => {
    expect(makeLinkPost({ ...d, text: 'Call 0788 123 456' }, me)).toMatchObject({ ok: false, field: 'text' });
    expect(makeLinkPost({ ...d, title: 'Write to me at a@b.rw for more' }, me)).toMatchObject({ ok: false, field: 'title' });
  });

  it('asks for a real link and a title', () => {
    expect(checkLink('')).toMatchObject({ ok: false });
    expect(checkLink('www.youtube.com/watch?v=abcDEF12345')).toEqual({ ok: false, message: 'Link must start with https://' });
    expect(makeLinkPost({ ...d, title: 'Hi' }, me)).toMatchObject({ ok: false, field: 'title' });
  });
});
