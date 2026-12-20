import { NextResponse } from 'next/server';
import { ask } from '@/brain/ask';
import { claudeModel } from '@/brain/claude';

/** The Oasis composer: one free question in, one plain-text answer out. */
export async function POST(req: Request) {
  let body: { question?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }
  const res = await ask(String(body?.question ?? ''), claudeModel());
  return res.ok ? NextResponse.json({ answer: res.answer }) : NextResponse.json({ error: res.message }, { status: 400 });
}
