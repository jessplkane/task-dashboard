/** The dummy query added to a redirect target. The client removes it again after load. */
export const SIGNED_IN_PARAM = 'signed-in';

/**
 * Netlify copies the request's query string onto a redirect whose `Location` has none
 * (https://github.com/opennextjs/opennextjs-netlify/issues/2209). On the OAuth callback that
 * would put the one-time `code` in the visitor's address bar. A `Location` with its own query
 * is left alone, so a query-less target gets a harmless one. Netlify's documented workaround
 * is a dummy query string: https://answers.netlify.com/t/13433
 *
 * Only applies when the request has a query to leak, so redirects from plain URLs stay clean.
 */
export function guardRedirectQuery(target: URL, request: URL): URL {
  if (request.search === '' || target.search !== '') return target;
  const guarded = new URL(target);
  guarded.searchParams.set(SIGNED_IN_PARAM, '1');
  return guarded;
}

/**
 * The same URL without the dummy query, as a path for `history.replaceState`, or null when
 * it has none. Other query parameters and the hash are kept.
 */
export function withoutSignedInParam(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has(SIGNED_IN_PARAM)) return null;
  url.searchParams.delete(SIGNED_IN_PARAM);
  return url.pathname + url.search + url.hash;
}
