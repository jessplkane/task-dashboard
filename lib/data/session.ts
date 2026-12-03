import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { DemoRole } from '../demo';
import { createForwardedAuthClient } from '../supabase/forwarded';
import { createClient } from '../supabase/server';
import type { Profile } from './types';

/**
 * The signed-in User, verified with the Auth server, or null. Use this, never
 * `getSession()`, which trusts the cookie without checking it.
 */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
});

/** Like `getUser`, but sends a signed-out visitor to sign-in. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  return user;
}

/** The signed-in User's own Profile. RLS lets a User read it, so no id filter beyond their own is needed. */
export async function getOwnProfile(): Promise<Profile | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return data;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

/** Starts Google sign-in. Returns the URL to send the visitor to, or null if Supabase refused. */
export async function startGoogleSignIn(redirectTo: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  return error ? null : data.url;
}

/** Completes the OAuth redirect: trades the one-time code for a session cookie. */
export async function exchangeCodeForSession(code: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return !error;
}

/**
 * Starts a Demo Session: signs the visitor in anonymously, then seeds their sandbox Project.
 * Returns the Project's id, or null if either step failed. A visitor who is signed in but
 * has no sandbox is signed out again, so the next attempt starts clean.
 *
 * `clientIp` is the visitor's address, forwarded so Supabase's per-IP limit on anonymous
 * sign-ins counts the visitor and not Netlify's server (see `createForwardedAuthClient`).
 */
export async function startDemoSession(
  role: DemoRole,
  clientIp: string | null,
): Promise<string | null> {
  const forwarded = await createForwardedAuthClient(clientIp);
  const { error: signInError } = await forwarded.auth.signInAnonymously();
  if (signInError) return null;

  // The seeding call runs as the new User through the ordinary client, which reads the
  // session cookie the sign-in just set.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('start_demo_session', { p_role: role });
  if (error) {
    await supabase.auth.signOut();
    return null;
  }
  return data.id;
}
