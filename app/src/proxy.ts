import { NextResponse, type NextRequest } from 'next/server';
import { clientIp, MAX_BODY, ruleFor, take } from '@/server/limit';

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
  // Abuse limits on the public API: a fair share per address, and no huge bodies.
  const rule = ruleFor(pathname);
  if (rule) {
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return NextResponse.json({ error: 'Too large' }, { status: 413 });
    const wait = take(rule.prefix + '|' + clientIp(req.headers), rule.perMinute);
    if (wait) return NextResponse.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429, headers: { 'retry-after': String(wait) } });
  }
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
