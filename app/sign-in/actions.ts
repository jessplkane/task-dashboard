'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { startGoogleSignIn } from '../../lib/data/session';
import { requestOrigin } from '../../lib/request-origin';
import { safeNextPath } from '../../lib/safe-next-path';
import { NEXT_COOKIE } from '../auth/next-cookie';

export async function signInWithGoogle(formData: FormData) {
  const next = safeNextPath(formData.get('next')?.toString());

  const origin = requestOrigin(await headers());

  const url = await startGoogleSignIn(`${origin}/auth/callback`);
  if (!url) redirect('/sign-in?error=oauth');

  // Carried in a cookie, not the redirect URL: Supabase matches redirect URLs against an
  // allow-list, and a query string can stop an entry from matching.
  (await cookies()).set(NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https:'),
    maxAge: 10 * 60,
    path: '/auth/callback',
  });
  redirect(url);
}
