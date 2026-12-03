import { isIP } from 'node:net';

/**
 * The visitor's IP address as Netlify saw it, or null when the request did not come through
 * Netlify (local development).
 *
 * Only `x-nf-client-connection-ip` is read. Netlify sets it itself. `x-forwarded-for` is not
 * used: its first entry is whatever the client sent, and Supabase rate-limits anonymous
 * sign-ins on the forwarded address, so trusting it would let a visitor pick a fresh address
 * for each sign-in and skip the limit. The value is checked as an IP address because it is
 * forwarded on as a header.
 */
export function clientIp(headers: Pick<Headers, 'get'>): string | null {
  const value = headers.get('x-nf-client-connection-ip')?.trim();
  return value && isIP(value) !== 0 ? value : null;
}
