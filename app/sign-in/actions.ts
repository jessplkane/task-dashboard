'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { startGoogleSignIn } from '../../lib/data/session';
import { safeNextPath } from '../../lib/safe-next-path';
import { NEXT_COOKIE } from '../auth/next-cookie';

export async function signInWithGoogle(formData: FormData) {
  const next = safeNextPath(formData.get('next')?.toString());

  const requestHeaders = await headers();
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';

  const url = await startGoogleSignIn(`${protocol}://${host}/auth/callback`);
  if (!url) redirect('/sign-in?error=oauth');

  // Carried in a cookie, not the redirect URL: Supabase matches redirect URLs against an
  // allow-list, and a query string can stop an entry from matching.
  (await cookies()).set(NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: 'lax',
    secure: protocol === 'https',
    maxAge: 10 * 60,
    path: '/auth/callback',
  });
  redirect(url);
}
