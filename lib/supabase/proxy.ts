import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from './database.types';
import { supabasePublishableKey, supabaseUrl } from './env';
import { safeNextPath } from '../safe-next-path';
import { showcaseEnabled } from '../showcase';

const PUBLIC_PATHS = ['/sign-in', '/auth/callback'];

/**
 * Refreshes the session cookies, then redirects by sign-in state.
 *
 * This is an early redirect for UX, not the authorization boundary. Pages and actions
 * re-check with `getUser()` in `lib/data/session.ts`, and RLS enforces access.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims verifies the token's signature; it does not trust the cookie as-is.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;
  // The design-system showcase has no data, so it needs no session (see `lib/showcase.ts`).
  const isPublic =
    PUBLIC_PATHS.includes(pathname) || (pathname === '/showcase' && showcaseEnabled());

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.search = '';
    // Keep the deep link, so signing in lands where the visitor was headed.
    const next = safeNextPath(pathname + search);
    if (next !== '/') url.searchParams.set('next', next);
    return redirectKeepingCookies(url, response);
  }

  if (signedIn && pathname === '/sign-in') {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return redirectKeepingCookies(url, response);
  }

  return response;
}

function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  from.headers.forEach((value, key) => {
    if (key.toLowerCase().startsWith('cache-control')) redirect.headers.set(key, value);
  });
  return redirect;
}
