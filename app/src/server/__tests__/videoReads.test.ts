import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryVideoReads, videoKey, videoReading, storedReading, FRESH_MS } from '../videoReads';
import { resetYouTube, spendYouTube, youTubeUsed } from '../quota';
import type { ResearchModel } from '@/brain/video';
import { parseLink } from '@/lib/embed';

const URL1 = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const post = { title: 'Farmers in Musanze lose tomatoes because there is no cold store', area: 'Musanze' };
const env = { YOUTUBE_API_KEY: 'k' };

function web() {
  const asked: string[] = [];
  const f = (async (u: string | URL) => {
    const url = String(u); asked.push(url);
    const json = (j: unknown) => new Response(JSON.stringify(j), { status: 200 });
    if (url.includes('/oembed')) return json({ title: 'Tomatoes rotting', author_name: 'Farm TV' });
    if (url.includes('/youtube/v3/videos')) return json({ items: [{ snippet: { title: 'Tomatoes rotting' }, statistics: { viewCount: '900' } }] });
    if (url.includes('/commentThreads')) return json({ items: [] });
    return new Response('no', { status: 404 });
  }) as typeof fetch;
  return { f, asked };
}
const ai = (summary = 'Tomatoes rot.'): ResearchModel & { n: number } => {
  const m = { n: 0, async read() { m.n++; return { json: { summary }, sources: [{ title: 'S', url: 'https://s.example' }] }; } };
  return m;
};

beforeEach(() => resetYouTube());

describe('video readings on the server', () => {
  it('reads a video once and shares it with the next post of the same video (any link form)', async () => {
    const store = new MemoryVideoReads(), { f, asked } = web(), m = ai();
    const a = await videoReading(post, URL1, { store, research: m, env, fetch: f, now: 1000 });
    const b = await videoReading({ title: 'Another post about the same video here' }, 'https://youtu.be/dQw4w9WgXcQ', { store, research: m, env, fetch: f, now: 2000 });
    expect(a?.read.summary).toBe('Tomatoes rot.');
    expect(b?.readAt).toBe(1000);
    expect(m.n).toBe(1);
    expect(asked.filter((u) => u.includes('googleapis')).length).toBe(2);
    expect(store.rows.get('youtube:dQw4w9WgXcQ')?.facts.top).toBeUndefined();
    expect((await storedReading(URL1, store))?.ai).toBe(true);
  });

  it('serves a stale reading at once and refreshes it in the background', async () => {
    const store = new MemoryVideoReads(), { f } = web();
    await videoReading(post, URL1, { store, research: ai('old'), env, fetch: f, now: 0 });
    const jobs: Array<() => Promise<void>> = [];
    const r = await videoReading(post, URL1, { store, research: ai('new'), env, fetch: f, now: FRESH_MS + 1, later: (j) => jobs.push(j) });
    expect(r?.read.summary).toBe('old');
    expect(jobs).toHaveLength(1);
    await jobs[0]();
    expect(store.rows.get('youtube:dQw4w9WgXcQ')?.read.summary).toBe('new');
    expect(store.rows.get('youtube:dQw4w9WgXcQ')?.tries).toBe(2);
  });

  it('two posts at the same moment share one reading', async () => {
    const store = new MemoryVideoReads(), { f } = web(), m = ai();
    await Promise.all([1, 2, 3].map(() => videoReading(post, URL1, { store, research: m, env, fetch: f, now: 5 })));
    expect(m.n).toBe(1);
  });

  it('a failed AI pass never replaces a good reading', async () => {
    const store = new MemoryVideoReads(), { f } = web();
    await videoReading(post, URL1, { store, research: ai('good'), env, fetch: f, now: 0 });
    const broken: ResearchModel = { async read() { throw new Error('down'); } };
    const r = await videoReading(post, URL1, { store, research: broken, env, fetch: f, now: FRESH_MS + 1 });
    expect(r?.read.summary).toBe('good');
  });

  it('stays inside the YouTube allowance, then uses oEmbed only', async () => {
    const store = new MemoryVideoReads(), { f, asked } = web();
    const tight = { ...env, YOUTUBE_DAILY_UNITS: '1' };
    const r = await videoReading(post, 'https://www.youtube.com/watch?v=aaaaaaaaaaa', { store, research: null, env: tight, fetch: f, now: 0 });
    expect(asked.some((u) => u.includes('googleapis'))).toBe(false);
    expect(r?.facts.title).toBe('Tomatoes rotting');
    expect(asked.some((u) => u.includes('/oembed'))).toBe(true);
  });

  it('counts the allowance per day', () => {
    expect(spendYouTube(5, { YOUTUBE_DAILY_UNITS: '6' }, 0)).toBe(true);
    expect(spendYouTube(2, { YOUTUBE_DAILY_UNITS: '6' }, 0)).toBe(false);
    expect(spendYouTube(2, { YOUTUBE_DAILY_UNITS: '6' }, 2 * 86400e3)).toBe(true);
    expect(youTubeUsed().units).toBe(2);
  });

  it('refuses links Echo does not support and keys a video by platform and id', async () => {
    expect(await videoReading(post, 'https://evil.example/v', { store: new MemoryVideoReads(), research: null })).toBeNull();
    expect(videoKey(parseLink(URL1)!)).toBe('youtube:dQw4w9WgXcQ');
  });
});
