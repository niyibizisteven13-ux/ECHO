import { NextResponse, type NextRequest } from 'next/server';

/**
 * contributors.<domain> is the helpers' front door: its home is the helper desk and /join is "join as helper".
 * Every other path is the same app, so links to posts, chats and You work on both addresses.
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get('host') ?? '').toLowerCase();
  if (!host.startsWith('contributors.')) return NextResponse.next();
  const { pathname } = req.nextUrl;
  const to = pathname === '/' ? '/contributors/desk' : pathname === '/join' ? '/contributors' : null;
  if (!to) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = to;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/', '/join'] };
