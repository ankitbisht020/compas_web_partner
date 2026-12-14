import { NextResponse, type NextRequest } from 'next/server';

/** Same name as REFRESH_COOKIE in lib/server/session.ts (proxy shouldn't import server modules). */
const REFRESH_COOKIE = 'compass_rt';

/** Sends anyone without a session to the login page, remembering where they were going. */
export function proxy(request: NextRequest) {
  if (request.cookies.has(REFRESH_COOKIE)) return NextResponse.next();
  const login = new URL('/login', request.url);
  const target = request.nextUrl.pathname + request.nextUrl.search;
  if (target !== '/') login.searchParams.set('next', target);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except the login and policy pages, API routes, uploads served from the API, and static files.
  matcher: ['/((?!login|legal|api|uploads|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)'],
};
