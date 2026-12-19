import { NextResponse } from 'next/server';
import { buildKit, type JsonModel } from '@/brain/oasis';

function claudeModel(): JsonModel | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || process.env.OASIS_MOCK === '1') return null;
  const model = process.env.OASIS_MODEL || 'claude-sonnet-5-5';
  return {
    async json(input: string) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model, max_tokens: 1200, messages: [{ role: 'user', content: input }] }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!r.ok) throw new Error('model ' + r.status);
      const data = (await r.json()) as { content?: Array<{ type: string; text?: string }> };
      const text = (data.content ?? []).map((c) => c.text ?? '').join('');
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      if (a < 0 || b < a) throw new Error('no json');
      return JSON.parse(text.slice(a, b + 1));
    },
  };
}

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
