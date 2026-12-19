import { NextResponse } from 'next/server';
import { oasis } from '@/brain';
import { claudeModel } from '@/brain/claude';
import { readProblem } from '../read';

export async function POST(req: Request) {
  const r = await readProblem(req);
  if ('error' in r) return r.error;
  const { triage, kit } = await oasis(claudeModel()).plan(r.problem);
  if (!kit) return NextResponse.json({ error: triage.block, message: triage.message }, { status: 422 });
  return NextResponse.json({ kit, path: triage.path });
}
