import { NextResponse } from 'next/server';
import { buildKit } from '@/brain/oasis';
import { claudeModel } from '@/lib/claude';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }
  const title = String(body.title ?? '').trim().slice(0, 160);
  if (title.length < 5) return NextResponse.json({ error: 'title too short' }, { status: 400 });
  const kit = await buildKit(
    { title, body: String(body.body ?? '').slice(0, 1000), category: String(body.category ?? '').slice(0, 40), area: String(body.area ?? '').slice(0, 60) },
    claudeModel(),
  );
  return NextResponse.json({ kit });
}
