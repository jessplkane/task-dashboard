import { cookies, headers } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCodeForSession } from '../../../lib/data/session';
import { guardRedirectQuery } from '../../../lib/guard-redirect-query';
import { requestOrigin } from '../../../lib/request-origin';
import { safeNextPath } from '../../../lib/safe-next-path';
import { NEXT_COOKIE } from '../next-cookie';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const origin = requestOrigin(await headers());

  const cookieStore = await cookies();
  const next = safeNextPath(cookieStore.get(NEXT_COOKIE)?.value);
  cookieStore.delete({ name: NEXT_COOKIE, path: '/auth/callback' });

  if (code && (await exchangeCodeForSession(code))) {
    return NextResponse.redirect(guardRedirectQuery(new URL(next, origin), request.nextUrl));
  }
  return NextResponse.redirect(new URL('/sign-in?error=auth', origin));
}
