import { describe, expect, it } from 'vitest';
import { minutesOf, planPost, readDirect, readByRules, readNorm, readVideo, readWithOasis, readYouTube, viewersByRules, type ResearchModel, type VideoFacts } from '../video';
import { claudeResearch } from '../claude';
import type { JsonModel } from '../oasis';

const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const post = { title: 'Farmers in Musanze lose tomatoes because there is no cold store', category: 'farming', area: 'Musanze' };

/** A fake web: YouTube oEmbed, Data API videos and comments. Records every address asked for. */
function web(opts: { details?: boolean } = {}) {
  const asked: string[] = [];
  const f = (async (u: string | URL) => {
    const url = String(u);
    asked.push(url);
    const json = (j: unknown) => new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/oembed')) return json({ title: 'Tomatoes rotting at Musanze market', author_name: 'Kigali Farm TV', thumbnail_url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', width: 200, height: 113 });
    if (url.includes('/youtube/v3/videos') && opts.details !== false) return json({ items: [{ snippet: { title: 'Tomatoes rotting at Musanze market', channelTitle: 'Kigali Farm TV', description: 'Farmers throw away a third of the harvest. Call +250 788 123 456 or visit https://spam.example', tags: ['tomato', 'farm'], publishedAt: '2026-11-02T10:00:00Z' }, statistics: { viewCount: '12400', likeCount: '310', commentCount: '45' }, contentDetails: { duration: 'PT4M13S' } }] });
    if (url.includes('/commentThreads')) return json({ items: [{ snippet: { topLevelComment: { snippet: { textDisplay: 'Same in Rubavu, we lose half', authorDisplayName: '@a', likeCount: 3 } } } }] });
    return new Response('no', { status: 404 });
  }) as typeof fetch;
  return { f, asked };
}

const json = (reply: unknown): JsonModel & { calls: string[] } => {
  const calls: string[] = [];
  return { calls, async json(input) { calls.push(input); return reply; } };
};

describe('reading a posted video', () => {
  it('reads public facts only, cleaned (no phone numbers or links)', async () => {
    const { f, asked } = web();
    const v = await readVideo(YT, { YOUTUBE_API_KEY: 'k' }, f);
    expect(v?.facts.title).toBe('Tomatoes rotting at Musanze market');
    expect(v?.facts.views).toBe(12400);
    expect(v?.facts.minutes).toBe(4);
    expect(v?.facts.about).not.toMatch(/788|spam\.example/);
    expect(v?.facts.top?.[0]).toMatch(/Rubavu/);
    expect(asked.every((u) => u.startsWith('https://'))).toBe(true);
  });

  it('works without a YouTube key (oEmbed only) and refuses links Echo does not support', async () => {
    const { f, asked } = web();
    const v = await readVideo(YT, {}, f);
    expect(v?.facts.title).toBeTruthy();
    expect(v?.facts.views).toBeUndefined();
    expect(asked.some((u) => u.includes('googleapis'))).toBe(false);
    expect(await readVideo('https://evil.example/video', {}, f)).toBeNull();
  });

  it('turns lengths and YouTube answers into facts', () => {
    expect(minutesOf('PT1H4M13S')).toBe(64);
    expect(minutesOf('PT20S')).toBe(1);
    expect(minutesOf('nope')).toBeUndefined();
    expect(readYouTube({})).toEqual({});
  });

  it('rules say what was read and never invent numbers', () => {
    const f: VideoFacts = { platform: 'YouTube', title: 'T', author: 'A', views: 1000, comments: 5 };
    const r = readByRules(post, f);
    expect(r.fallback).toBe(true);
    expect(r.signals).toEqual(['1,000 views on YouTube', '5 comments']);
    expect(r.read).toEqual(['Title', 'Views']);
    expect(r.found).toEqual([]);
    expect(r.viewers).toBe('');
  });

  it('says how many viewers have the problem too, only by counting', () => {
    expect(viewersByRules(['Same in Rubavu', 'Nice video', 'we also lose half'])).toBe('2 of 3 top comments say they have this too.');
    expect(viewersByRules(['Nice video'])).toBe('Oasis read 1 top comment.');
    expect(viewersByRules(undefined)).toBe('');
  });

  it('keeps research facts only with an https source, and cleans them', () => {
    const base = readByRules(post, { platform: 'YouTube', title: 'T', author: '' });
    const raw = { summary: 'Tomatoes rot.', found: ['Cold rooms cost 5,000 RWF a crate a week (2025)'], check: ['A third is lost'] };
    expect(readNorm(raw, base, [], false).found).toEqual([]);
    const r = readNorm(raw, base, [{ title: 'NAEB', url: 'https://naeb.gov.rw/x' }, { title: 'bad', url: 'http://x.example' }], true);
    expect(r.found).toHaveLength(1);
    expect(r.sources).toEqual([{ title: 'NAEB', url: 'https://naeb.gov.rw/x' }]);
    expect(r.read).toContain('Picture');
    expect(r.read).toContain('Web');
  });

  it('sends only public words to the research model, with the still, and retries without a still that fails', async () => {
    const seen: Array<{ prompt: string; image?: string }> = [];
    const m: ResearchModel = {
      async read(prompt, image) {
        seen.push({ prompt, image });
        if (image) throw new Error('image 400');
        return { json: { summary: 'Tomatoes rot at the market.', problem: 'No cold store', found: ['x'] }, sources: [{ title: 'S', url: 'https://s.example' }] };
      },
    };
    const f: VideoFacts = { platform: 'YouTube', title: 'T', author: 'A', thumb: 'https://i.ytimg.com/a.jpg' };
    const r = await readWithOasis({ ...post, body: 'secret-body-zq9' }, f, m);
    expect(seen).toHaveLength(2);
    expect(seen[0].image).toBe('https://i.ytimg.com/a.jpg');
    expect(seen[1].image).toBeUndefined();
    expect(seen[0].prompt).not.toMatch(/zq9/);
    expect(r.summary).toBe('Tomatoes rot at the market.');
    expect(r.fallback).toBeUndefined();
  });
});

describe('planning at the moment of posting', () => {
  it('builds the plan from what Oasis read in the video', async () => {
    const { f } = web();
    const plan = json({ who: 'Tomato farmers', idea: { title: 'Shared cold crates', how: 'Rent 10 crates' }, name: 'Baridi', price: 500, cost: 200, say: 'Hi', needs: [], week: [], earn: 'e', risk: 'r' });
    const out = await planPost(post, YT, { json: plan, research: null }, readDirect({ research: null }, { YOUTUBE_API_KEY: 'k' }, f));
    if ('block' in out) throw new Error('blocked');
    expect(out.kit.name).toBe('Baridi');
    expect(out.read?.signals[0]).toMatch(/12,400 views/);
    expect(out.read?.viewers).toBe('1 of 1 top comments say they have this too.');
    expect(plan.calls[0]).toContain('<video>');
    expect(plan.calls[0]).toContain('Same in Rubavu');
    expect(out.video?.top).toBeUndefined();
  });

  it('plans without a video, and stops when triage stops the post', async () => {
    const out = await planPost(post, undefined, { json: null, research: null });
    if ('block' in out) throw new Error('blocked');
    expect(out.read).toBeNull();
    expect(out.kit.fallback).toBe(true);
    const bad = await planPost({ title: 'Call me on +250 788 123 456 about water' }, undefined, { json: null, research: null });
    expect('block' in bad && bad.block).toBe('phone');
  });

  it('uses rules (no AI) in mock mode or without a key', () => {
    expect(claudeResearch({})).toBeNull();
    expect(claudeResearch({ ANTHROPIC_API_KEY: 'x', OASIS_MOCK: '1' })).toBeNull();
    expect(claudeResearch({ ANTHROPIC_API_KEY: 'x' })).not.toBeNull();
  });
});
