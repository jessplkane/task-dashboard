const first = (value: string | null) => value?.split(',')[0]?.trim() || null;

/**
 * The origin the browser used, such as `https://task-dshbrd.netlify.app`.
 *
 * `request.url` is the server's own idea of its origin, which behind a proxy or on a
 * different loopback name is not what the visitor typed. Redirects built from it can
 * send the visitor to the wrong host, so build them from the forwarded headers instead.
 */
export function requestOrigin(headers: Pick<Headers, 'get'>): string {
  const host = first(headers.get('x-forwarded-host')) ?? first(headers.get('host'));
  if (!host) throw new Error('Request has no Host header.');
  const protocol = first(headers.get('x-forwarded-proto')) ?? 'http';
  return `${protocol}://${host}`;
}
