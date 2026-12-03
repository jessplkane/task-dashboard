'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { clientIp } from '../../lib/client-ip';
import { parseDemoRole } from '../../lib/demo';
import { startDemoSession, startGoogleSignIn } from '../../lib/data/session';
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

/** "Try the demo": signs in anonymously and seeds a sandbox Project in the chosen role. */
export async function startDemo(formData: FormData) {
  const role = parseDemoRole(formData.get('role'));
  if (!role) redirect('/sign-in?error=demo');

  const projectId = await startDemoSession(role, clientIp(await headers()));
  if (!projectId) redirect('/sign-in?error=demo');

  redirect(`/projects/${projectId}`);
}
