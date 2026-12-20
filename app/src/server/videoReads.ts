/**
 * Oasis's video readings, kept on the server (Postgres: 0009_video_reads.sql) and shared by every post of the
 * same video. A video is read once, then kept fresh: after a day the old reading is served at once and a new one
 * is made in the background. Two posts of the same video at the same time share one reading.
 * Server only.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readVideo, readWithOasis, type ResearchModel, type VideoFacts, type VideoRead } from '@/brain/video';
import type { Problem } from '@/brain/types';
import { parseLink, type Embed } from '@/lib/embed';
import { spendYouTube } from './quota';

export interface StoredRead { video: string; url: string; facts: VideoFacts; read: VideoRead; ai: boolean; readAt: number; tries: number }

export interface VideoReadStore {
  get(video: string): Promise<StoredRead | null>;
  save(r: StoredRead): Promise<void>;
}

export class MemoryVideoReads implements VideoReadStore {
  rows = new Map<string, StoredRead>();
  async get(v: string) { return this.rows.get(v) ?? null; }
  async save(r: StoredRead) { this.rows.set(r.video, r); if (this.rows.size > 2000) this.rows.delete(this.rows.keys().next().value as string); }
}

type Row = { video: string; url: string; facts: VideoFacts; read: VideoRead; ai: boolean; read_at: string; tries: number };

export class SupabaseVideoReads implements VideoReadStore {
  constructor(private db: SupabaseClient) {}
  async get(v: string) {
    const r = await this.db.from('video_reads').select('video, url, facts, read, ai, read_at, tries').eq('video', v).maybeSingle();
    if (r.error) throw new Error('video_reads: ' + r.error.message);
    const d = r.data as Row | null;
    return d ? { video: d.video, url: d.url, facts: d.facts, read: d.read, ai: d.ai, readAt: Date.parse(d.read_at), tries: d.tries } : null;
  }
  async save(x: StoredRead) {
    const r = await this.db.from('video_reads').upsert({ video: x.video, url: x.url, facts: x.facts, read: x.read, ai: x.ai, read_at: new Date(x.readAt).toISOString(), tries: x.tries });
    if (r.error) throw new Error('video_reads: ' + r.error.message);
  }
}

declare global { var __echoVideoReads: VideoReadStore | undefined }

/** Postgres when the server has NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY; otherwise memory (for trying). */
export function getVideoReads(env: Record<string, string | undefined> = process.env): VideoReadStore {
  if (globalThis.__echoVideoReads) return globalThis.__echoVideoReads;
  const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
  const store = url && key ? new SupabaseVideoReads(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })) : new MemoryVideoReads();
  return (globalThis.__echoVideoReads = store);
}

/** One key per video, whatever form the link was pasted in. */
export const videoKey = (e: Embed) => `${e.platform}:${e.id}`;

/** A reading is fresh for a day (numbers and comments move); a rules-only one is retried after an hour. */
export const FRESH_MS = 24 * 3600e3;
export const RETRY_MS = 3600e3;
export const isFresh = (r: StoredRead, now: number) => now - r.readAt < (r.ai ? FRESH_MS : RETRY_MS);

const inflight = new Map<string, Promise<StoredRead>>();

/** Read the video now (public facts, then Oasis), within the YouTube allowance. Never throws. */
async function readNow(p: Problem, e: Embed, research: ResearchModel | null, env: Record<string, string | undefined>, f: typeof fetch, prev: StoredRead | null, now: number): Promise<StoredRead> {
  const useYt = e.platform === 'youtube' && !!env.YOUTUBE_API_KEY && spendYouTube(2, env, now); // videos.list + commentThreads.list
  const v = await readVideo(e.url, useYt ? env : { ...env, YOUTUBE_API_KEY: undefined }, f);
  const facts: VideoFacts = v?.facts ?? { platform: e.platform, title: '', author: '' };
  const read = await readWithOasis(p, facts, research);
  const ai = !read.fallback;
  // A failed AI pass never replaces a good earlier reading.
  if (!ai && prev?.ai) return { ...prev, readAt: now, tries: prev.tries + 1 };
  return { video: videoKey(e), url: e.url, facts: { ...facts, top: undefined }, read, ai, readAt: now, tries: (prev?.tries ?? 0) + 1 };
}

export interface ReadDeps {
  store: VideoReadStore;
  research: ResearchModel | null;
  env?: Record<string, string | undefined>;
  fetch?: typeof fetch;
  now?: number;
  /** Run work after the answer is sent (Next's `after`). Without it, stale readings are refreshed inline. */
  later?: (job: () => Promise<void>) => void;
}

/**
 * The reading for a video link: from the store when fresh; stale ones are served at once and refreshed in the
 * background; missing ones are made now. Null for a link Echo does not support.
 */
export async function videoReading(p: Problem, url: string, d: ReadDeps): Promise<StoredRead | null> {
  const e = parseLink(url);
  if (!e) return null;
  const env = d.env ?? process.env, f = d.fetch ?? fetch, now = d.now ?? Date.now();
  const key = videoKey(e);
  let prev: StoredRead | null = null;
  try { prev = await d.store.get(key); } catch (err) { console.warn('[video-reads] get failed', key, String(err)); }
  if (prev && isFresh(prev, now)) return prev;

  const run = () => {
    const going = inflight.get(key);
    if (going) return going;
    const job = readNow(p, e, d.research, env, f, prev, now)
      .then(async (r) => { try { await d.store.save(r); } catch (err) { console.warn('[video-reads] save failed', key, String(err)); } return r; })
      .finally(() => inflight.delete(key));
    inflight.set(key, job);
    return job;
  };
  if (prev && d.later) { d.later(async () => { await run(); }); return prev; }
  return run();
}

/** Only a finished reading, never starting one (for screens that just show it). */
export async function storedReading(url: string, store: VideoReadStore): Promise<StoredRead | null> {
  const e = parseLink(url);
  if (!e) return null;
  try { return await store.get(videoKey(e)); } catch { return null; }
}

