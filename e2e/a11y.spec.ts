import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { expectNoViolations, SCHEMES } from './axe';
import { SANDBOX_PROJECT, startDemo } from './demo';

// An axe pass over the pages a visitor lands on: sign-in, the Project list and the Board, in
// both themes. The showcase spec covers the design-system primitives and their open states.

test.describe('sign-in page', () => {
  for (const scheme of SCHEMES) {
    test(`has no axe violations, ${scheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/sign-in');
      await expect(page.getByRole('button', { name: 'Try the demo as Owner' })).toBeVisible();
      await expectNoViolations(page);
    });
  }
});

test.describe('signed-in pages', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let projectId: string;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    projectId = await startDemo(page, 'owner');
  });

  test.afterAll(async () => {
    await context.close();
  });

  for (const scheme of SCHEMES) {
    test(`Project list has no axe violations, ${scheme} theme`, async () => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await expect(page.getByRole('link', { name: SANDBOX_PROJECT })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expectNoViolations(page);
    });

    test(`Board has no axe violations, ${scheme} theme`, async () => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/projects/${projectId}`);
      await expect(page.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expectNoViolations(page);
    });

    test(`Board has no axe violations mid keyboard drag, ${scheme} theme`, async () => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/projects/${projectId}`);
      await page.waitForLoadState('networkidle');
      const handle = page.getByRole('button', { name: /Drag Audit image sizes/i });
      await handle.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('ArrowRight');
      await expectNoViolations(page);
      await page.keyboard.press('Escape');
    });
  }
});
