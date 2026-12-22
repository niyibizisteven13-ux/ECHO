/**
 * Oasis reads a posted video at the moment of posting, on the server, and plans the Solve path from it.
 *
 * What it reads is only public: the platform's oEmbed (title, channel, still), and for YouTube with the owner's
 * YOUTUBE_API_KEY the official Data API (description, tags, date, length, views, likes, comment count, top comments).
 * With Claude it also looks at the video's still picture and checks the topic on the web (only the public title,
 * topic and place go into a search). It never downloads the video and never sends anything about the person.
 * Every answer says what Oasis read, lists its sources and says it can be wrong.
 */
import { buildKit, type JsonModel } from './oasis';
import { researchPost, researchText, type Research } from './research';
import { triage } from './triage';
import { problemModel } from './model';
import type { Kit, Problem } from './types';
import { PLATFORM_NAME, parseLink, type Embed } from '@/lib/embed';
import { clean, fetchInfo } from '@/lib/oembed';
import { fetchYouTubeComments, YT_ID } from '@/lib/ytcomments';

export interface Source { title: string; url: string }

/** Public facts about one video. Plain text only, cleaned like every outside text (no links, phones or emails). */
export interface VideoFacts {
  platform: string;
  title: string;
  author: string;
  about?: string;
  tags?: string[];
  published?: string;
  minutes?: number;
  views?: number;
  likes?: number;
  comments?: number;
  top?: string[];
  thumb?: string;
}

/** What Oasis understood from the video. Shown on the post and used for the plan. */
export interface VideoRead {
  /** One or two sentences: what the video shows. */
  summary: string;
  /** The problem the video shows, in plain words. */
  problem: string;
  who: string;
  where: string;
  /** Signs that people care (views, comments, what viewers said). */
  signals: string[];
  /** What viewers say in the video's comments, in one line (empty when Oasis read no comments). */
  viewers: string;
  /** Claims in the video that nobody has checked yet. */
  check: string[];
  /** What the web research found that matters for a business plan (market, who already sells a fix, prices). Each one comes with the sources below. */
  found: string[];
  /** What Oasis actually read, so the person knows its limits ("Title", "Description", "12 comments", "Picture", "Web"). */
  read: string[];
  sources: Source[];
  /** Rules only (no AI key, or the AI failed). */
  fallback?: boolean;
}

export interface PostPlan { video: VideoFacts | null; read: VideoRead | null; kit: Kit; path: string; /** Web research for posts without a video (a video's research is inside read). */ research?: Research | null }

/** A model that can look at a picture and search the web, then answer with JSON. Real one is Claude (claude.ts). */
export interface ResearchModel {
  read(prompt: string, image?: string): Promise<{ json: unknown; sources: Source[] }>;
}

const num = (x: unknown) => { const n = Number(x); return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined; };

/** ISO 8601 length ("PT1H4M13S") in whole minutes, at least 1. */
export function minutesOf(iso: unknown): number | undefined {
  const m = typeof iso === 'string' ? iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) : null;
  if (!m) return undefined;
  return Math.max(1, Math.round((+(m[1] ?? 0)) * 60 + (+(m[2] ?? 0)) + (+(m[3] ?? 0)) / 60));
}

/** Read YouTube's videos.list answer (snippet, statistics, contentDetails). */
export function readYouTube(j: unknown): Partial<VideoFacts> {
  const it = (j as { items?: Array<Record<string, Record<string, unknown>>> })?.items?.[0];
  if (!it) return {};
  const s = it.snippet ?? {}, st = it.statistics ?? {}, c = it.contentDetails ?? {};
  return {
    title: clean(s.title, 120) || undefined,
    author: clean(s.channelTitle, 60) || undefined,
    about: clean(s.description, 1200) || undefined,
    tags: Array.isArray(s.tags) ? s.tags.slice(0, 8).map((t) => clean(t, 30)).filter(Boolean) : undefined,
    published: typeof s.publishedAt === 'string' ? s.publishedAt.slice(0, 10) : undefined,
    minutes: minutesOf(c.duration),
    views: num(st.viewCount), likes: num(st.likeCount), comments: num(st.commentCount),
  };
}

async function youTubeDetails(id: string, key: string | undefined, f: typeof fetch): Promise<Partial<VideoFacts>> {
  if (!key || !YT_ID.test(id)) return {};
  try {
    const r = await f(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${id}&key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(4000) });
    return r.ok ? readYouTube(await r.json()) : {};
  } catch { return {}; }
}

/** Everything public Echo may read about a pasted video link. Null when the link is not one Echo supports. */
export async function readVideo(url: string, env: Record<string, string | undefined> = process.env, f: typeof fetch = fetch): Promise<{ e: Embed; facts: VideoFacts } | null> {
  const e = parseLink(url);
  if (!e) return null;
  const yt = e.platform === 'youtube';
  const [info, more, top] = await Promise.all([
    fetchInfo(e.url, f),
    yt ? youTubeDetails(e.id, env.YOUTUBE_API_KEY, f) : Promise.resolve({}),
    yt ? fetchYouTubeComments(e.id, env.YOUTUBE_API_KEY, f, 100, 100) : Promise.resolve(null),
  ]);
  const facts: VideoFacts = {
    platform: PLATFORM_NAME[e.platform],
    title: info?.title ?? '',
    author: info?.author ?? '',
    thumb: info?.thumb,
    ...Object.fromEntries(Object.entries(more).filter(([, v]) => v !== undefined)),
  };
  // The most liked first: what most viewers agree with leads the reading.
  if (top?.length) facts.top = [...top].sort((a, b) => b.likes - a.likes).slice(0, 40).map((c) => c.text.slice(0, 200));
  return { e, facts };
}

const fmt = (n: number) => n.toLocaleString('en-US');

/** What Oasis read, in a few words each, so nobody thinks it watched the whole video. */
export function readList(f: VideoFacts, extra: { picture?: boolean; web?: boolean } = {}): string[] {
  const r: string[] = [];
  if (f.title) r.push('Title');
  if (f.about) r.push('Description');
  if (f.top?.length) r.push(`${f.top.length} comments`);
  if (f.views !== undefined) r.push('Views');
  if (extra.picture) r.push('Picture');
  if (extra.web) r.push('Web');
  return r;
}

/** Signs of demand straight from the numbers. Never invented: only what the platform reported. */
export function signalsOf(f: VideoFacts): string[] {
  const s: string[] = [];
  if (f.views) s.push(`${fmt(f.views)} views on ${f.platform}`);
  if (f.comments) s.push(`${fmt(f.comments)} comments`);
  if (f.likes) s.push(`${fmt(f.likes)} likes`);
  return s;
}

/** The facts as text for the plan prompt (public only). */
export function videoText(f: VideoFacts, r: VideoRead | null, comments = 40): string {
  return JSON.stringify({
    platform: f.platform, title: f.title, channel: f.author, description: f.about?.slice(0, 600), tags: f.tags,
    published: f.published, minutes: f.minutes, views: f.views, likes: f.likes, comments: f.comments,
    viewers_said: f.top?.slice(0, comments),
    oasis_read: r ? { summary: r.summary, problem: r.problem, who: r.who, where: r.where, viewers: r.viewers, unchecked: r.check, research: r.found } : undefined,
  });
}

const SAME = /\b(same|me too|us too|here too|also|nanjye|natwe|twebwe)\b/i;
/** Rules only: count the viewers who say they have the problem too. Never a guess beyond that count. */
export function viewersByRules(top: string[] | undefined): string {
  if (!top?.length) return '';
  const same = top.filter((t) => SAME.test(t)).length;
  return same ? `${same} of ${top.length} top comments say they have this too.` : `Oasis read ${top.length} top comment${top.length === 1 ? '' : 's'}.`;
}

/** Rules only: what Echo can say without AI. */
export function readByRules(p: Problem, f: VideoFacts): VideoRead {
  const m = problemModel({ ...p, body: `${p.body ?? ''} ${f.title} ${f.about ?? ''}` });
  const first = f.about?.split(/(?<=[.!?])\s/)[0]?.slice(0, 160);
  return {
    summary: [f.title ? `${f.platform} video: ${f.title}` : `A ${f.platform} video`, f.author ? `by ${f.author}.` : '.'].join(' ').replace(' .', '.') + (first ? ` ${first}` : ''),
    problem: p.title,
    who: m.who,
    where: p.area || '',
    signals: signalsOf(f),
    viewers: viewersByRules(f.top),
    check: [],
    found: [],
    read: readList(f),
    sources: [],
    fallback: true,
  };
}

export const READ_TASK =
  'You are Oasis, the problem-solving assistant of Echo, an app in Rwanda. A person just posted this video as a problem to solve. You cannot watch the video: you get its public facts in <video> and, when there is one, its still picture. Then research it for a business plan: use web search at most 4 times to find, for Rwanda (or East Africa if Rwanda has nothing): how many people have this problem, who already sells a fix and at what price in RWF, rules or permits that apply, and what has worked elsewhere. Search only with the public title, topic and place; never search for the person. Reply as JSON only: {"summary":"what the video shows, max 30 words","problem":"the problem it shows, max 15 words","who":"who has this problem, max 6 words","where":"place in Rwanda if known, else empty","signals":["up to 3 signs people care, only from the given numbers, comments or sources"],"viewers":"what viewers say in viewers_said (most liked first): the problems, needs, prices and ideas they mention, max 30 words, empty if there are none","check":["up to 3 claims in the video that are not checked yet, each max 15 words"],"found":["up to 4 research facts useful for a business plan, each max 25 words, each one you found in a source, with its year if known"]}. Plain text only, no links, no phone numbers, no names of private people. Never invent numbers.';

const STR = (x: unknown, n: number) => clean(x, n);
const LIST = (x: unknown, k: number, n: number) => (Array.isArray(x) ? x : []).slice(0, k).map((y) => clean(y, n)).filter(Boolean);
const httpsOnly = (s: Source[]) => s.filter((x) => /^https:\/\/[^\s]+$/.test(x.url)).slice(0, 5).map((x) => ({ title: clean(x.title, 80) || new URL(x.url).hostname, url: x.url }));

/** Clean the model's answer into a safe VideoRead. */
export function readNorm(raw: unknown, base: VideoRead, sources: Source[], picture: boolean): VideoRead {
  const j = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const src = httpsOnly(sources);
  const signals = LIST(j.signals, 3, 120);
  return {
    summary: STR(j.summary, 220) || base.summary,
    problem: STR(j.problem, 120) || base.problem,
    who: STR(j.who, 50) || base.who,
    where: STR(j.where, 50) || base.where,
    signals: [...new Set([...base.signals, ...signals])].slice(0, 5),
    viewers: base.viewers ? STR(j.viewers, 240) || base.viewers : '',
    check: LIST(j.check, 3, 120),
    // A research fact is kept only when a real source came back with it.
    found: src.length ? LIST(j.found, 4, 180) : [],
    read: [...base.read, ...(picture ? ['Picture'] : []), ...(src.length ? ['Web'] : [])],
    sources: src,
  };
}

/** Oasis reads the video: AI when there is a key, rules otherwise. Never throws. */
export async function readWithOasis(p: Problem, f: VideoFacts, model: ResearchModel | null): Promise<VideoRead> {
  const base = readByRules(p, f);
  if (!model) return base;
  const data = { title: p.title, topic: p.category ?? '', place: p.area ?? '', country: 'Rwanda' };
  const prompt = `${READ_TASK}\n\n<post>${JSON.stringify(data)}</post>\n<video>${videoText(f, null)}</video>`;
  const tries: Array<string | undefined> = f.thumb ? [f.thumb, undefined] : [undefined];
  for (const image of tries) {
    try {
      const r = await model.read(prompt, image);
      return readNorm(r.json, { ...base, fallback: undefined }, r.sources, !!image);
    } catch { /* a still that cannot be loaded: try once without it */ }
  }
  return base;
}

/**
 * At the moment of posting: triage, read the video (when there is one), then build the plan with what was read.
 * Returns null when triage stops the post (danger, phone numbers); the person already saw that check on the phone.
 */
export type GetReading = (p: Problem, url: string) => Promise<{ facts: VideoFacts; read: VideoRead } | null>;

/** Default reading: read now, keep nothing (tests and tools). The app's route passes the server store (server/videoReads.ts). */
export function readDirect(models: { research: ResearchModel | null }, env: Record<string, string | undefined> = process.env, f: typeof fetch = fetch): GetReading {
  return async (p, url) => {
    const v = await readVideo(url, env, f);
    return v ? { facts: v.facts, read: await readWithOasis(p, v.facts, models.research) } : null;
  };
}

/**
 * At the moment of posting: triage, read the video (when there is one), then build the plan with what was read.
 * Returns a block when triage stops the post (danger, phone numbers); the person already saw that check on the phone.
 */
export async function planPost(
  p: Problem, url: string | undefined,
  models: { json: JsonModel | null; research: ResearchModel | null },
  getReading: GetReading = readDirect(models),
): Promise<PostPlan | { block: string; message: string }> {
  const t = triage(p);
  if (!t.ok) return { block: t.block ?? 'blocked', message: t.message ?? '' };
  const v = url ? await getReading(t.problem, url) : null;
  const read = v?.read ?? null;
  // No video: Oasis researches the post itself (public title, topic and place only) and plans with what it found.
  const research = v ? null : await researchPost(t.problem, models.research);
  const kit = await buildKit(t.problem, models.json, v ? videoText(v.facts, read, 10) : undefined, research && !research.fallback ? researchText(research) : undefined);
  if (read && kit.fallback && read.signals.length) kit.risk = `${kit.risk} Video so far: ${read.signals.join(', ')}.`.slice(0, 240);
  const facts = v ? { ...v.facts, top: undefined } : null;
  return { video: facts, read, kit, path: t.path, research };
}
