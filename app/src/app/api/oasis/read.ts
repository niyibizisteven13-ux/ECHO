import { NextResponse } from 'next/server';
import type { Problem } from '@/brain/types';

type Body = Record<string, unknown>;

/** Read and size-limit a problem from a JSON request body. */
export async function readProblem(req: Request): Promise<{ problem: Problem; body: Body } | { error: NextResponse }> {
  let body: Body;
  try { body = await req.json(); } catch { return { error: NextResponse.json({ error: 'bad json' }, { status: 400 }) }; }
  if (!body || typeof body !== 'object') return { error: NextResponse.json({ error: 'bad json' }, { status: 400 }) };
  const src = (body.problem && typeof body.problem === 'object' ? body.problem : body) as Body;
  const problem: Problem = {
    title: String(src.title ?? '').slice(0, 160),
    body: String(src.body ?? '').slice(0, 1000),
    category: String(src.category ?? '').slice(0, 40),
    area: String(src.area ?? '').slice(0, 60),
  };
  return { problem, body };
}
