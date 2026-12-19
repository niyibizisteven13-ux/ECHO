import { NextResponse, type NextRequest } from 'next/server';

/**
 * Two front doors on the same app:
 * - contributors.<domain> is the helpers' door: its home is the helper desk and /join is "join as helper".
 * - contributor.<domain> is the contributor app: requests are rewritten to /c/*.
 * Every other path is the same app, so links to posts, chats and You work on every address.
 * On any host the contributor app is still reachable at /c for local work.
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get('host') ?? '').toLowerCase();
  const { pathname } = req.nextUrl;
  if (host.startsWith('contributors.')) {
    const to = pathname === '/' ? '/contributors/desk' : pathname === '/join' ? '/contributors' : null;
    if (!to) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = to;
    return NextResponse.rewrite(url);
  }
  if (host.startsWith('contributor.') && !pathname.startsWith('/c') && !pathname.startsWith('/api')) {
    const url = req.nextUrl.clone();
    url.pathname = '/c' + (pathname === '/' ? '' : pathname);
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'] };
