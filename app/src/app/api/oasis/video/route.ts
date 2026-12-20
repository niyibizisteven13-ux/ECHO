import { NextResponse } from 'next/server';
import { parseLink } from '@/lib/embed';
import { getVideoReads, storedReading } from '@/server/videoReads';

/** Oasis's stored reading of a video link, for any phone (the post page, the comments sheet). Never starts a new one. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url') ?? '';
  if (url.length > 400 || !parseLink(url)) return NextResponse.json({ error: 'unsupported link' }, { status: 400 });
  const s = await storedReading(url, getVideoReads());
  if (!s) return new NextResponse(null, { status: 204 });
  return NextResponse.json({ video: s.facts, read: s.read, at: s.readAt }, { headers: { 'cache-control': 'public, max-age=300' } });
}
