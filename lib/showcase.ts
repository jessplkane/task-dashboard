/**
 * The design-system showcase at `/showcase` exists in `next dev`, and in a production build
 * only when `SHOWCASE=1` is set for both build and server. Playwright sets it; Netlify does
 * not, so the deployed site has no such route. Read at call time, not at import.
 */
export function showcaseEnabled(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.SHOWCASE === '1';
}
