/**
 * Returns `next` if it is a same-origin path, otherwise `/`. Guards the post-sign-in
 * redirect against open redirects such as `//evil.com` or `https://evil.com`.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  // Control characters (including tab and newline) can be stripped by URL parsers.
  if (/[\u0000-\u001f]/.test(next)) return '/';
  return next;
}
