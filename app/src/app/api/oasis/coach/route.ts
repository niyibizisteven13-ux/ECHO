import { NextResponse } from 'next/server';
import { oasis, STAGE, type CoachContext } from '@/brain';
import { claudeModel } from '@/brain/claude';
import type { MissionKind } from '@/brain/types';
import { readProblem } from '../read';

const n = (x: unknown, max = 1e9) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));

export async function POST(req: Request) {
  const r = await readProblem(req);
  if ('error' in r) return r.error;
  const c = (r.body.context ?? {}) as Record<string, unknown>;
  const step = String(c.step ?? '') as MissionKind;
  if (!(step in STAGE)) return NextResponse.json({ error: 'unknown step' }, { status: 400 });
  const t = (c.talks ?? {}) as Record<string, unknown>;
  const ctx: CoachContext = {
    step,
    mode: c.mode === 'community' ? 'community' : 'business',
    metoo: n(c.metoo, 1e6), talks: { yes: n(t.yes, 1e4), maybe: n(t.maybe, 1e4), no: n(t.no, 1e4) },
    yes10: n(c.yes10, 10), tried: n(c.tried, 1e4), sales: n(c.sales, 1e6),
    sold: n(c.sold), spent: n(c.spent), price: n(c.price), score: n(c.score, 100),
  };
  const coach = await oasis(claudeModel()).coach(r.problem, ctx);
  return NextResponse.json({ coach });
}
