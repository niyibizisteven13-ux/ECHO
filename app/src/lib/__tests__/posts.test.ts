import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseDoc } from '@/lib/doc';
import { ARTICLE_MIN, blocks, readMinutes } from '@/lib/article';
import { addComment, checkComment, loadComments } from '@/lib/comments';
import { readThreads, fetchYouTubeComments, isCleanComment, sameWords, YT_ID } from '@/lib/ytcomments';
import { emptyDraft, hasContent, loadDraft, saveDraft } from '@/lib/draft';
import { loadPhotos, savePhotos, MAX_PHOTOS } from '@/lib/media';
import { frameRatio } from '@/ui/Post';

// A small stand-in for the phone's storage.
const mem = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); },
  removeItem: (k: string) => { mem.delete(k); }, clear: () => mem.clear(),
} });

describe('documents as links', () => {
  it('knows PDFs, Word, slides and Google Docs', () => {
    expect(parseDoc('https://example.org/files/water-report_2026.pdf')).toMatchObject({ type: 'PDF', name: 'water report 2026', host: 'example.org' });
    expect(parseDoc('https://docs.google.com/document/d/abc/edit')?.type).toBe('Google Doc');
    expect(parseDoc('https://docs.google.com/presentation/d/abc/edit')?.type).toBe('Slides');
    expect(parseDoc('https://drive.google.com/file/d/abc/view')?.type).toBe('Document');
    expect(parseDoc('https://x.org/a.docx')?.type).toBe('Word');
  });
  it('refuses http, logins in the link and pages that are not documents', () => {
    expect(parseDoc('http://example.org/a.pdf')).toBeNull();
    expect(parseDoc('https://user:pw@example.org/a.pdf')).toBeNull();
    expect(parseDoc('https://example.org/page')).toBeNull();
    expect(parseDoc('javascript:alert(1)//a.pdf')).toBeNull();
  });
});

describe('articles', () => {
  it('turns ## and - into headings and lists, the rest into paragraphs', () => {
    expect(blocks('Intro line one\nline two\n\n## Why\n- cheap\n- near\n\nEnd')).toEqual([
      { t: 'p', text: 'Intro line one line two' },
      { t: 'h', text: 'Why' },
      { t: 'ul', items: ['cheap', 'near'] },
      { t: 'p', text: 'End' },
    ]);
  });
  it('never makes HTML: tags stay as words', () => {
    expect(blocks('<script>x</script>')).toEqual([{ t: 'p', text: '<script>x</script>' }]);
  });
  it('counts minutes to read', () => {
    expect(readMinutes('word '.repeat(600))).toBe(3);
    expect(readMinutes('short')).toBe(1);
    expect(ARTICLE_MIN).toBeGreaterThan(0);
  });
});

describe('comments', () => {
  beforeEach(() => localStorage.clear());
  it('blocks phone numbers and emails, and empty or long text', () => {
    expect(checkComment('call 0788 123 456').ok).toBe(false);
    expect(checkComment('write a@b.com').ok).toBe(false);
    expect(checkComment('   ').ok).toBe(false);
    expect(checkComment('x'.repeat(301)).ok).toBe(false);
    expect(checkComment('  I have this too  ')).toEqual({ ok: true, text: 'I have this too' });
  });
  it('keeps the newest first on this phone', () => {
    addComment('p1', 'first', { name: 'Aline' }, 1);
    addComment('p1', 'second', { name: 'Eric', verified: true }, 2);
    expect(loadComments('p1').map((c) => c.text)).toEqual(['second', 'first']);
    expect(loadComments('p2')).toEqual([]);
  });
});

describe('YouTube comments', () => {
  const api = { items: [
    { snippet: { topLevelComment: { snippet: { authorDisplayName: '@kalisa', textDisplay: 'Great idea, see https://x.y and call 0788123456', likeCount: 4, publishedAt: '2026-12-01T00:00:00Z' } } } },
    { snippet: {} },
  ] };
  it('reads plain text and removes links and phone numbers', () => {
    const r = readThreads(api);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ by: 'kalisa', likes: 4 });
    expect(r[0].text).not.toMatch(/http|0788/);
  });
  const c = (by: string, text: string, id = by) => ({ snippet: { topLevelComment: { snippet: { authorDisplayName: '@' + by, authorChannelId: { value: id }, textOriginal: text, likeCount: 1, publishedAt: '2026-12-01T00:00:00Z' } } } });
  it('shows each comment once and one per person', () => {
    const r = readThreads({ items: [
      c('aline', 'The pump in our village broke the same way.'),
      c('eric', 'the pump in our village broke the SAME way!!'),
      c('aline', 'Another thing from me about pumps here.'),
      c('jean', 'We fixed ours with a local welder in Musanze.'),
    ] });
    expect(r.map((x) => x.by)).toEqual(['aline', 'jean']);
  });
  it('drops spam, bots, one-word and emoji-only comments, and removes emoji', () => {
    for (const t of ['First!', 'nice', '🔥🔥🔥🔥', 'Sub to my channel for more videos', 'Great video, message me on WhatsApp', 'I made $500 per day with crypto trading',
      'Who else is watching in 2026', 'hahahahahahahahaha so funny', 'good good good good good good']) {
      expect(readThreads({ items: [c('x', t)] }), t).toEqual([]);
    }
    const r = readThreads({ items: [c('mugisha', 'This is the first time I see a fix this simple 🔥👏')] });
    expect(r[0].text).toBe('This is the first time I see a fix this simple');
    expect(isCleanComment('Very clear, thank you for showing the prices.')).toBe(true);
    expect(sameWords('Hello,  World!')).toBe('hello world');
  });
  it('keeps at most 10, in YouTube order', () => {
    const r = readThreads({ items: Array.from({ length: 30 }, (_, i) => c('p' + i, `Comment number ${i} about the water point`)) });
    expect(r).toHaveLength(10);
    expect(r[0].by).toBe('p0');
  });
  it('does nothing without the owner key or with a bad id', async () => {
    const f = vi.fn();
    expect(await fetchYouTubeComments('dQw4w9WgXcQ', '', f)).toBeNull();
    expect(await fetchYouTubeComments('bad id', 'k', f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
    expect(YT_ID.test('dQw4w9WgXcQ')).toBe(true);
  });
  it('asks YouTube with the key when set', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(api)));
    const r = await fetchYouTubeComments('aaaaaaaaaaa', 'KEY', f as unknown as typeof fetch);
    expect(r).toHaveLength(1);
    expect(String((f.mock.calls[0] as unknown[])[0])).toContain('googleapis.com/youtube/v3/commentThreads');
  });
});

describe('drafts and collections', () => {
  beforeEach(() => localStorage.clear());
  it('a link or an article alone is worth keeping', () => {
    expect(hasContent({ ...emptyDraft(), mode: 'link', url: 'https://youtu.be/x' })).toBe(true);
    expect(hasContent({ ...emptyDraft(), mode: 'article', body: 'words' })).toBe(true);
    expect(hasContent(emptyDraft())).toBe(false);
  });
  it('old drafts load with the new fields', () => {
    localStorage.setItem('echo:draft:post', JSON.stringify({ v: 1, at: 1, mode: 'text', text: 'old draft text' }));
    expect(loadDraft()).toMatchObject({ photos: [], url: '', body: '' });
  });
  it('saves up to 10 photos in order', () => {
    const list = Array.from({ length: 12 }, (_, i) => 'data:image/jpeg;base64,' + i);
    expect(savePhotos('p9', list)).toBe(true);
    expect(loadPhotos('p9', 12)).toEqual(list.slice(0, MAX_PHOTOS));
    saveDraft({ ...emptyDraft(), photos: list.slice(0, 2), photo: list[0] });
    expect(loadDraft()?.photos).toHaveLength(2);
  });
  it('keeps the frame between 4:5 and 1.91:1', () => {
    expect(frameRatio(0.3)).toBe(0.8);
    expect(frameRatio(3)).toBe(1.91);
    expect(frameRatio(NaN)).toBe(1);
  });
});
