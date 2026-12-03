import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './database.types';
import { supabaseUrl } from './env';

/**
 * A server client that sends `Sb-Forwarded-For`, so Supabase rate-limits a sign-in on the
 * visitor's IP address and not on Netlify's. Supabase honours the header only on a request made
 * with a secret API key, which bypasses RLS. So this client is for the one sign-in call and
 * nothing else: read and write data through `createClient` in `server.ts`, never through this.
 * Import it only from `lib/data/session.ts`.
 *
 * Needs `SUPABASE_SECRET_KEY` (server only, not `NEXT_PUBLIC_`), and IP Address Forwarding turned
 * on in the project's Auth rate-limit settings.
 */
export async function createForwardedAuthClient(clientIp: string | null) {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error('Missing SUPABASE_SECRET_KEY. See .env.example.');

  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, secretKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) =>
        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
    // No address, no header: local development has no proxy, so Supabase sees the real one.
    global: clientIp ? { headers: { 'sb-forwarded-for': clientIp } } : undefined,
  });
}
