import { NextResponse } from 'next/server';
import { fetchYouTubeComments, YT_ID } from '@/lib/ytcomments';
import { spendYouTube } from '@/server/quota';

/** Top comments of a YouTube video (plain text). 204 when the owner has not set a YouTube key yet. */
export async function GET(req: Request) {
  const v = new URL(req.url).searchParams.get('v') ?? '';
  if (!YT_ID.test(v)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  // Within the day's YouTube allowance; past it, the sheet shows Echo's own comments only.
  const list = process.env.YOUTUBE_API_KEY && spendYouTube(1) ? await fetchYouTubeComments(v) : null;
  if (list === null) return new NextResponse(null, { status: 204 });
  return NextResponse.json({ comments: list }, { headers: { 'cache-control': 'private, max-age=600' } });
}
