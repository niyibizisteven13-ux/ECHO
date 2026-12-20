import { NextResponse } from 'next/server';
import { parseLink } from '@/lib/embed';
import { fetchInfo } from '@/lib/oembed';

/** Paste a link, get its public title and author (plain text). Unsupported links are refused. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url') ?? '';
  if (url.length > 400 || !parseLink(url)) return NextResponse.json({ error: 'unsupported link' }, { status: 400 });
  const info = await fetchInfo(url);
  return NextResponse.json(info ?? { title: '', author: '' }, { headers: { 'cache-control': 'private, max-age=3600' } });
}
