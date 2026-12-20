import { NextResponse } from 'next/server';
import { fetchYouTubeComments, YT_ID } from '@/lib/ytcomments';

/** Top comments of a YouTube video (plain text). 204 when the owner has not set a YouTube key yet. */
export async function GET(req: Request) {
  const v = new URL(req.url).searchParams.get('v') ?? '';
  if (!YT_ID.test(v)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const list = await fetchYouTubeComments(v);
  if (list === null) return new NextResponse(null, { status: 204 });
  return NextResponse.json({ comments: list }, { headers: { 'cache-control': 'private, max-age=600' } });
}
