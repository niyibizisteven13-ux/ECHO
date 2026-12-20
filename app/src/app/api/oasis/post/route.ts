import { NextResponse } from 'next/server';
import { claudeModel, claudeResearch } from '@/brain/claude';
import { planPost, type PostPlan } from '@/brain/video';
import { readProblem } from '../read';

/** Same post twice (Share, then Solve opened before the answer came back) is read once. */
const cache = new Map<string, { at: number; plan: PostPlan }>();

/**
 * Called by the phone the moment a post is shared. On the server, Oasis reads the post's video link (public
 * facts, still picture, web check) and builds the Solve plan from it, so Solve opens ready.
 * Nothing about the person is sent: only the post's public words, topic, place and link.
 */
export async function POST(req: Request) {
  const r = await readProblem(req);
  if ('error' in r) return r.error;
  const url = typeof r.body.url === 'string' ? r.body.url.trim().slice(0, 400) : '';
  const key = JSON.stringify([r.problem, url]);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return NextResponse.json(hit.plan);
  const out = await planPost(r.problem, url || undefined, { json: claudeModel(), research: claudeResearch() });
  if ('block' in out) return NextResponse.json({ error: out.block, message: out.message }, { status: 422 });
  if (cache.size > 300) cache.clear();
  cache.set(key, { at: Date.now(), plan: out });
  return NextResponse.json(out);
}
