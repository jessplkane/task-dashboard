import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { accessToken, SANDBOX_PROJECT, startDemo } from './demo';
import { requireSupabase } from './env';

const PROJECT_ID = '3f0c5a52-7d2e-4b6f-9a1c-2e8d4b7a6c10';

test.describe('signed out', () => {
  test('the home page redirects to sign-in', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Task Dashboard' })).toBeVisible();
  });

  test('a deep link redirects to sign-in and keeps the path in next', async ({ page }) => {
    await page.goto(`/projects/${PROJECT_ID}`);
    await expect(page).toHaveURL(/\/sign-in\?/);
    expect(new URL(page.url()).searchParams.get('next')).toBe(`/projects/${PROJECT_ID}`);
  });

  test('a deep link keeps its query string in next', async ({ page }) => {
    await page.goto(`/projects/${PROJECT_ID}?view=board`);
    expect(new URL(page.url()).searchParams.get('next')).toBe(`/projects/${PROJECT_ID}?view=board`);
  });

  test('the sign-in page offers Google and both demo roles, with no console errors', async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));

    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Try the demo as Owner' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Try the demo as Member' })).toBeEnabled();
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('the auth callback without a code returns to sign-in with an error', async ({ page }) => {
    await page.goto('/auth/callback');
    await expect(page).toHaveURL(/\/sign-in\?error=auth$/);
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText(
      'Sign-in did not complete. Try again.',
    );
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  });

  test('an unknown error code shows no message', async ({ page }) => {
    await page.goto('/sign-in?error=<script>alert(1)</script>');
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
  });

  for (const table of ['projects', 'members', 'tasks', 'profiles']) {
    test(`the database refuses an unauthenticated read of ${table}`, async () => {
      const { url, publishableKey } = requireSupabase();
      const response = await fetch(`${url}/rest/v1/${table}?select=*`, {
        headers: { apikey: publishableKey },
      });
      expect(response.ok).toBe(false);
      expect(await response.json()).toMatchObject({ code: '42501' });
    });
  }
});

test.describe('Demo Session', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let projectId: string;
  let token: string;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    projectId = await startDemo(page, 'owner');
    token = await accessToken(context);
  });

  test.afterAll(async () => {
    await context?.close();
  });

  test('the header shows the visitor and a Sign out button', async () => {
    await expect(page.getByRole('banner').getByText('Guest', { exact: true })).toBeVisible();
    await expect(page.getByRole('banner').getByRole('button', { name: 'Sign out' })).toBeVisible();
  });

  test('the session survives a reload', async () => {
    await page.reload();
    await expect(page).toHaveURL(`/projects/${projectId}`);
    await expect(page.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
    await expect(page.getByRole('banner').getByText('Guest', { exact: true })).toBeVisible();
  });

  test('the sign-in page sends a signed-in visitor home', async () => {
    await page.goto('/sign-in');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
  });

  test('Sign out ends the session', async () => {
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();

    const cookies = await context.cookies();
    expect(cookies.filter((cookie) => /^sb-.*-auth-token/.test(cookie.name))).toEqual([]);

    await page.goto('/');
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.goto(`/projects/${projectId}`);
    expect(new URL(page.url()).pathname).toBe('/sign-in');
    expect(new URL(page.url()).searchParams.get('next')).toBe(`/projects/${projectId}`);
  });

  test('the Auth server no longer accepts the old session', async () => {
    const { url, publishableKey } = requireSupabase();
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
    });
    expect(response.ok).toBe(false);
  });
});
