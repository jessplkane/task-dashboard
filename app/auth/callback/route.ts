import { cookies, headers } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { exchangeCodeForSession } from '../../../lib/data/session';
import { requestOrigin } from '../../../lib/request-origin';
import { safeNextPath } from '../../../lib/safe-next-path';
import { NEXT_COOKIE } from '../next-cookie';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const origin = requestOrigin(await headers());

  const cookieStore = await cookies();
  const rawNext = cookieStore.get(NEXT_COOKIE)?.value;
  const next = safeNextPath(rawNext);
  cookieStore.delete({ name: NEXT_COOKIE, path: '/auth/callback' });

  if (code && (await exchangeCodeForSession(code))) {
    const target = new URL(next, origin);
    const response = NextResponse.redirect(target);
    // TEMPORARY: remove once the `?code=` on the post-sign-in URL is explained.
    response.headers.set(
      'x-auth-debug',
      JSON.stringify({
        requestUrl: request.url,
        origin,
        rawNext: rawNext ?? null,
        next,
        target: target.href,
      }),
    );
    return response;
  }
  return NextResponse.redirect(new URL('/sign-in?error=auth', origin));
}
