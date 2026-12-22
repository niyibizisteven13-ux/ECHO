/**
 * The phone's side of "Oasis reads it at posting": the moment a post is shared, the server reads its video
 * link and builds the Solve plan (/api/oasis/post). The answer is kept on this phone with the post until
 * accounts move it to the database, so Solve opens with the plan ready and the post shows what Oasis read.
 */
import type { PostPlan, VideoFacts, VideoRead } from '@/brain/video';
import type { Research } from '@/brain/research';
import type { Kit } from '@/brain/types';
import { acceptKit, initState, SOLVE_KEY, type SolveState } from '@/solve/engine';
import { emit } from './bus';
import { loadMine, type StoredProblem } from './problems';

export interface SavedRead { read: VideoRead | null; video: VideoFacts | null; at: number; pending?: boolean; /** Web research for a post without a video. */ research?: Research | null }

const KEY = (id: string) => `echo:read:${id}`;

export function loadRead(id: string): SavedRead | null {
  try { const raw = localStorage.getItem(KEY(id)); return raw ? (JSON.parse(raw) as SavedRead) : null; } catch { return null; }
}
function saveRead(id: string, v: SavedRead | null) {
  try { if (v) localStorage.setItem(KEY(id), JSON.stringify(v)); else localStorage.removeItem(KEY(id)); } catch { /* phone full: the plan still works */ }
  emit();
}

/** The video link of a post, if it has one. */
export const videoUrl = (p: Pick<StoredProblem, 'media'>) => (p.media?.kind === 'embed' ? p.media.embed.url : undefined);

/** Ask the server for the plan (and, for a video, what Oasis read). Saves the read. Null when offline or stopped. */
export async function fetchPostPlan(p: StoredProblem): Promise<{ kit: Kit; read: VideoRead | null } | null> {
  const url = videoUrl(p);
  if (url && !loadRead(p.id)?.read) saveRead(p.id, { read: null, video: null, at: Date.now(), pending: true });
  try {
    const r = await fetch('/api/oasis/post', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: p.title, body: p.body ?? '', category: p.category ?? '', area: p.area ?? '', url }),
    });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as PostPlan;
    if (url) saveRead(p.id, { read: j.read, video: j.video, at: Date.now() });
    else if (j.research && !j.research.fallback) saveRead(p.id, { read: null, video: null, research: j.research, at: Date.now() });
    return { kit: j.kit, read: j.read };
  } catch {
    if (url && loadRead(p.id)?.pending) saveRead(p.id, null);
    return null;
  }
}

/** Posts shared with no connection: Oasis reads them as soon as the phone is back online. */
const WAIT = 'echo:plan-wait';
const waiting = (): string[] => { try { return JSON.parse(localStorage.getItem(WAIT) || '[]') as string[]; } catch { return []; } };
const setWaiting = (ids: string[]) => { try { if (ids.length) localStorage.setItem(WAIT, JSON.stringify(ids.slice(-20))); else localStorage.removeItem(WAIT); } catch { /* phone full */ } };

/**
 * Right after Share: build the plan in the background and keep it as the post's Solve start, so tapping Solve
 * needs no wait. A Solve the person already started is never replaced.
 */
export async function planOnPost(p: StoredProblem): Promise<void> {
  const got = await fetchPostPlan(p);
  if (!got) {
    if (!navigator.onLine && !waiting().includes(p.id)) setWaiting([...waiting(), p.id]);
    return;
  }
  setWaiting(waiting().filter((x) => x !== p.id));
  try {
    if (localStorage.getItem(SOLVE_KEY(p.id))) return;
    const s: SolveState = acceptKit(initState(p), got.kit);
    localStorage.setItem(SOLVE_KEY(p.id), JSON.stringify(s));
  } catch { /* Solve will ask again */ }
}

/** Back online: build the plans of posts shared while offline, one at a time. */
let catching = false;
export async function catchUp(): Promise<void> {
  if (catching || !navigator.onLine) return;
  catching = true;
  try {
    for (const id of waiting()) {
      const p = loadMine().find((x) => x.id === id);
      if (!p) { setWaiting(waiting().filter((x) => x !== id)); continue; }
      await planOnPost(p);
      if (!navigator.onLine) break;
    }
  } finally { catching = false; }
}

const asked = new Set<string>();
/** A phone that did not post the video (or lost it) gets Oasis's reading from the server, once per post. */
export async function syncRead(id: string, url: string): Promise<void> {
  if (asked.has(id) || loadRead(id)) return;
  asked.add(id);
  try {
    const r = await fetch('/api/oasis/video?url=' + encodeURIComponent(url));
    if (r.status !== 200) return;
    const j = (await r.json()) as { read: VideoRead; video: VideoFacts; at: number };
    if (j.read && !loadRead(id)) saveRead(id, { read: j.read, video: j.video, at: j.at });
  } catch { /* offline: nothing to show */ }
}
