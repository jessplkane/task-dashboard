import { expect, type BrowserContext, type Page } from '@playwright/test';
import { requireSupabase } from './env';

/** The Project every Demo Session is seeded with. */
export const SANDBOX_PROJECT = 'Website relaunch';

/**
 * Starts a Demo Session from the sign-in page and waits for the seeded Project to be ready.
 *
 * Each call spends one of Supabase's anonymous sign-ins (30 an hour per IP by default), so a
 * spec file starts one per role, in a `beforeAll` shared by its tests, not one per test.
 */
export async function startDemo(page: Page, role: 'owner' | 'member'): Promise<string> {
  await page.goto('/sign-in');
  await page
    .getByRole('button', { name: `Try the demo as ${role === 'owner' ? 'Owner' : 'Member'}` })
    .click();
  await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
  // The Board and the Members panel are client components: wait until they are interactive.
  await page.waitForLoadState('networkidle');
  return page.url().split('/projects/')[1];
}

/** The signed-in visitor's access token, from the Supabase session cookies. */
export async function accessToken(context: BrowserContext): Promise<string> {
  const chunks = (await context.cookies())
    .filter((cookie) => /^sb-.*-auth-token(\.\d+)?$/.test(cookie.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (chunks.length === 0) throw new Error('No Supabase session cookie. Is the visitor signed in?');
  const raw = decodeURIComponent(chunks.map((cookie) => cookie.value).join(''));
  const session = JSON.parse(Buffer.from(raw.replace(/^base64-/, ''), 'base64url').toString());
  return session.access_token;
}

/**
 * A hand-crafted PostgREST request as the visitor, bypassing the UI. Returns the status and body
 * so a test can show the database refused it. `Prefer: return=representation` makes a write that
 * RLS filtered out come back as an empty array, which is how "nothing was deleted" shows.
 */
export async function rest(
  context: BrowserContext,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<{ status: number; body: unknown }> {
  const { url, publishableKey } = requireSupabase();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${await accessToken(context)}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}
