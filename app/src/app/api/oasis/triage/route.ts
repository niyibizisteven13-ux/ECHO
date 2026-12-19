import { NextResponse } from 'next/server';
import { triage } from '@/brain';
import { readProblem } from '../read';

export async function POST(req: Request) {
  const r = await readProblem(req);
  if ('error' in r) return r.error;
  const t = triage(r.problem);
  return NextResponse.json({ ok: t.ok, block: t.block ?? null, message: t.message, path: t.path, label: t.model.label, who: t.model.who });
}
