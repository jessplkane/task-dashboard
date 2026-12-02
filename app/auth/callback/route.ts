import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCodeForSession } from '../../../lib/data/session';
import { safeNextPath } from '../../../lib/safe-next-path';
import { NEXT_COOKIE } from '../next-cookie';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');

  const cookieStore = await cookies();
  const next = safeNextPath(cookieStore.get(NEXT_COOKIE)?.value);
  cookieStore.delete({ name: NEXT_COOKIE, path: '/auth/callback' });

  if (code && (await exchangeCodeForSession(code))) {
    return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL('/sign-in?error=auth', request.url));
}
