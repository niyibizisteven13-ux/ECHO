import { NextResponse, type NextRequest } from 'next/server';

/**
 * The contributor site is a separate app at contributor.<domain>.
 * Same project, different layout: requests on that host are rewritten to /c/*.
 * On any other host the contributor app is still reachable at /c for local work.
 */
export function proxy(req: NextRequest) {
  const host = (req.headers.get('host') ?? '').toLowerCase();
  const { pathname } = req.nextUrl;
  if (host.startsWith('contributor.') && !pathname.startsWith('/c') && !pathname.startsWith('/api')) {
    const url = req.nextUrl.clone();
    url.pathname = '/c' + (pathname === '/' ? '' : pathname);
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'] };
