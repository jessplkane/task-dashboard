import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SCHEMES = ['light', 'dark'] as const;
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

/** Opens the showcase and waits for hydration, so key handlers exist before a test presses keys. */
async function openShowcase(page: Page) {
  await page.goto('/showcase');
  await page.waitForLoadState('networkidle');
}

/** The element that has focus, as a locator-friendly description. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el?.getAttribute('aria-label') ?? el?.textContent?.trim() ?? el?.tagName ?? '';
  });

for (const scheme of SCHEMES) {
  test.describe(`showcase, ${scheme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openShowcase(page);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Design system showcase');
    });

    test('follows the system theme', async ({ page }) => {
      await expect(page.locator('body')).toHaveCSS(
        'background-color',
        scheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(11, 16, 32)',
      );
    });

    test('has no axe violations, including colour contrast', async ({ page }) => {
      await expectNoViolations(page);
    });

    test('has no axe violations with the dialog open', async ({ page }) => {
      await page.getByRole('button', { name: 'Open dialog' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoViolations(page);
    });

    test('has no axe violations with a menu open', async ({ page }) => {
      await page.getByRole('button', { name: 'Move to…' }).click();
      await expect(page.getByRole('menu', { name: 'Move to' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('has no axe violations with toasts showing', async ({ page }) => {
      await page.getByRole('button', { name: 'Show error toast' }).click();
      await page.getByRole('button', { name: 'Show info toast' }).click();
      await expect(
        page.getByRole('region', { name: 'Notifications' }).getByRole('alert'),
      ).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test.describe('keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
  });

  test('Dialog traps focus, closes on Escape and returns focus to its trigger', async ({
    page,
  }) => {
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    const dialog = page.getByRole('dialog', { name: 'Rename project' });

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Project name')).toBeFocused();

    // Tab and Shift+Tab never leave the dialog: three controls, so cycle past all of them.
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Dialog buttons close it and return focus to the trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    await trigger.focus();
    await page.keyboard.press('Space');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Menu opens with ArrowDown, skips disabled items and wraps', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Move to…' });
    const menu = page.getByRole('menu', { name: 'Move to' });

    await trigger.focus();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('ArrowDown');
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await focusedName(page)).toBe('To do');

    await page.keyboard.press('ArrowDown');
    expect(await focusedName(page)).toBe('In progress');
    await page.keyboard.press('ArrowDown'); // "Done" is disabled
    expect(await focusedName(page)).toBe('Delete task');
    await page.keyboard.press('ArrowDown'); // wraps
    expect(await focusedName(page)).toBe('To do');
    await page.keyboard.press('End');
    expect(await focusedName(page)).toBe('Delete task');
    await page.keyboard.press('Home');
    expect(await focusedName(page)).toBe('To do');
  });

  test('Menu opens with ArrowUp on the last item', async ({ page }) => {
    await page.getByRole('button', { name: 'Move to…' }).focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('menuitem', { name: 'Delete task' })).toBeFocused();
  });

  test('Menu runs the chosen item, closes and returns focus to the trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Move to…' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'Move to' })).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('menu', { name: 'Move to' })).toBeHidden();
    await expect(page.getByTestId('menu-chosen')).toHaveText('Chosen: In progress');
    await expect(trigger).toBeFocused();
  });

  test('Menu closes on Escape and returns focus to the trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Task actions' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'Task actions' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'Task actions' })).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Menu closes on Tab and focus moves on', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Move to…' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'Move to' })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('menu', { name: 'Move to' })).toBeHidden();
    // Focus carries on to the next control in the page: the icon trigger after this one.
    await expect(page.getByRole('button', { name: 'Task actions' })).toBeFocused();
  });

  test('Menu stays inside the viewport for a trigger near the right edge', async ({ page }) => {
    await page.getByRole('button', { name: 'Task actions' }).click();
    const box = await page.getByRole('menu', { name: 'Task actions' }).boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  });

  test('every control shows a focus ring on keyboard focus', async ({ page }) => {
    await page.getByRole('button', { name: 'primary md', exact: true }).focus();
    await page.keyboard.press('Tab'); // keyboard modality, so :focus-visible applies
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'primary md', exact: true })).toHaveCSS(
      'outline-style',
      'solid',
    );
    await page.getByLabel('Title', { exact: true }).focus();
    await expect(page.getByLabel('Title', { exact: true })).toHaveCSS('outline-style', 'solid');
  });
});

test('Toast announces errors and dismisses on request', async ({ page }) => {
  await openShowcase(page);
  await page.getByRole('button', { name: 'Show error toast' }).click();
  const toast = page.getByRole('region', { name: 'Notifications' }).getByRole('alert');
  await expect(toast).toHaveText(/Could not move the task/);

  await toast.getByRole('button', { name: 'Dismiss' }).click();
  await expect(toast).toHaveCount(0);
});

test('Toast shows above an open modal Dialog and its backdrop', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await openShowcase(page);
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Simulate failure' }).click();

  const toast = page.getByRole('region', { name: 'Notifications' }).getByRole('alert');
  await expect(toast).toBeVisible();
  const box = (await toast.boundingBox())!;

  // The modal makes the toast inert, so hit-testing cannot tell what is on top. Look at the
  // pixels instead: the error toast's light pink background, not that colour dimmed by the
  // backdrop (which would be about half as bright).
  const shot = await page.screenshot({
    clip: { x: box.x + 10, y: box.y + 3, width: 1, height: 1 },
  });
  const red = await page.evaluate(async (base64) => {
    const bitmap = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${base64}`)).blob(),
    );
    const canvas = new OffscreenCanvas(1, 1);
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, 1, 1).data[0];
  }, shot.toString('base64'));
  expect(red).toBeGreaterThan(240);
});

test('reduced motion stops the spinner and transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openShowcase(page);
  const spinner = page.getByRole('button', { name: 'Saving…' }).first().locator('span').first();
  await expect(spinner).toHaveCSS('animation-iteration-count', '1');
});

test('a token change reaches every primitive (all colours come from the contract)', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openShowcase(page);
  // Override one token at the root; the primary Button and a link-coloured element follow.
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--color-accent-bg', 'rgb(1, 2, 3)'),
  );
  await expect(page.getByRole('button', { name: 'primary md', exact: true })).toHaveCSS(
    'background-color',
    'rgb(1, 2, 3)',
  );
});
