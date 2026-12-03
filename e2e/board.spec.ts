import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { rest, startDemo } from './demo';

// One Demo Session as Owner, shared by the tests below. Each test picks Tasks the earlier ones
// have not moved, and reads the Board it starts from, so none depends on another's result.
// Persistence is always checked through a reload: the Board is optimistic, so the DOM alone
// would show a move the server refused.

const column = (page: Page, label: string) => page.getByRole('region', { name: label });
const card = (page: Page, title: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 4, name: title, exact: true }) });
const handle = (page: Page, title: string) => page.getByRole('button', { name: `Drag ${title}` });
const announcer = (page: Page) => page.locator('p[aria-live="assertive"]');

async function titlesIn(page: Page, label: string): Promise<string[]> {
  return column(page, label).getByRole('heading', { level: 4 }).allTextContents();
}

async function reload(page: Page) {
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/**
 * A pointer drag of a Task to the bottom of a column: take the handle, cross the activation
 * distance, then glide to just under the column's last card. The handle is scrolled into view
 * first, then both points are measured, so they are in the same viewport.
 */
async function dragHandleToBottomOf(page: Page, title: string, label: string) {
  await handle(page, title).scrollIntoViewIfNeeded();
  const box = await handle(page, title).boundingBox();
  if (!box) throw new Error(`No drag handle for ${title}`);
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const target = await belowLastCard(page, label);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 8, start.y + 8, { steps: 4 });
  await page.mouse.move(target.x, target.y, { steps: 25 });
  await page.mouse.up();
}

/** The point just under the last card of a column, which a drag reads as "after every card". */
async function belowLastCard(page: Page, label: string) {
  const last = column(page, label).getByRole('listitem').last();
  const box = await last.boundingBox();
  if (!box) throw new Error(`${label} has no cards`);
  return { x: box.x + box.width / 2, y: box.y + box.height - 2 };
}

/**
 * The first arrow key after picking a card up. dnd-kit's keyboard sensor starts listening a
 * tick after the drag starts (and the announcement is made), so a key pressed the moment the
 * announcement shows can be lost: press again until the move is announced.
 */
async function firstArrow(page: Page, key: string, announced: RegExp) {
  await expect(async () => {
    await page.keyboard.press(key);
    await expect(announcer(page)).toHaveText(announced, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
}

/**
 * Waits until the database's column holds the Tasks, in the order, that the Board shows. A move
 * is saved by a Server Action after the Board has already changed, and a reload or a second
 * move before the save lands would race it.
 */
async function expectSaved(page: Page, context: BrowserContext, label: string, status: string) {
  const shown = await titlesIn(page, label);
  await expect
    .poll(async () => {
      const { body } = await rest(
        context,
        `tasks?select=title&status=eq.${status}&order=position,id`,
      );
      return (body as Array<{ title: string }>).map((row) => row.title);
    })
    .toEqual(shown);
}

test.describe.configure({ mode: 'serial' });

test.describe('Board as Owner', () => {
  let context: BrowserContext;
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await startDemo(page, 'owner');
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('a pointer drag to Done persists', async () => {
    const [todo, done] = [await titlesIn(page, 'To do'), await titlesIn(page, 'Done')];
    expect(todo).toContain('Audit image sizes');

    await dragHandleToBottomOf(page, 'Audit image sizes', 'Done');

    const expectedTodo = todo.filter((title) => title !== 'Audit image sizes');
    const expectedDone = [...done, 'Audit image sizes'];
    await expect.poll(() => titlesIn(page, 'To do')).toEqual(expectedTodo);
    await expect.poll(() => titlesIn(page, 'Done')).toEqual(expectedDone);

    await expectSaved(page, context, 'To do', 'todo');
    await expectSaved(page, context, 'Done', 'done');
    await reload(page);
    expect(await titlesIn(page, 'To do')).toEqual(expectedTodo);
    expect(await titlesIn(page, 'Done')).toEqual(expectedDone);
  });

  test('a pointer drag reorders inside a column and persists', async () => {
    const before = await titlesIn(page, 'In progress');
    expect(before.length).toBeGreaterThan(2);
    const [first, ...rest] = before;

    await dragHandleToBottomOf(page, first, 'In progress');

    await expect.poll(() => titlesIn(page, 'In progress')).toEqual([...rest, first]);
    await expectSaved(page, context, 'In progress', 'in_progress');
    await reload(page);
    expect(await titlesIn(page, 'In progress')).toEqual([...rest, first]);
  });

  test('a keyboard move through the columns is announced and persists', async () => {
    const title = 'Collect customer quotes';
    expect(await titlesIn(page, 'To do')).toContain(title);

    await handle(page, title).focus();
    await page.keyboard.press('Space');
    await expect(announcer(page)).toHaveText(
      new RegExp(`^Picked up ${title}\\. To do, position \\d+ of \\d+\\.$`),
    );
    await firstArrow(
      page,
      'ArrowRight',
      new RegExp(`^${title}: In progress, position \\d+ of \\d+\\.$`),
    );
    await page.keyboard.press('ArrowRight');
    await expect(announcer(page)).toHaveText(
      new RegExp(`^${title}: Done, position \\d+ of \\d+\\.$`),
    );
    await page.keyboard.press('Space');
    await expect(announcer(page)).toHaveText(
      new RegExp(`^Dropped ${title}\\. Done, position \\d+ of \\d+\\.$`),
    );
    await expect(column(page, 'Done').getByRole('heading', { name: title })).toBeVisible();
    // Focus follows the card to its new column.
    await expect(handle(page, title)).toBeFocused();

    await expectSaved(page, context, 'Done', 'done');
    await reload(page);
    expect(await titlesIn(page, 'Done')).toContain(title);
    expect(await titlesIn(page, 'To do')).not.toContain(title);
  });

  test('a keyboard move back across two columns, and a reorder, persist', async () => {
    const title = 'Collect customer quotes';
    await handle(page, title).focus();
    await page.keyboard.press('Space');
    await expect(announcer(page)).toHaveText(new RegExp(`^Picked up ${title}\\. Done,`));
    await firstArrow(page, 'ArrowLeft', new RegExp(`^${title}: In progress,`));
    await page.keyboard.press('ArrowLeft');
    await expect(announcer(page)).toHaveText(new RegExp(`^${title}: To do,`));
    await page.keyboard.press('Space');
    await expect(announcer(page)).toHaveText(new RegExp(`^Dropped ${title}\\. To do,`));
    await expect(column(page, 'To do').getByRole('heading', { name: title })).toBeVisible();

    await expectSaved(page, context, 'To do', 'todo');
    // Now inside the column: one step up changes the order, and the announcement says where.
    const before = await titlesIn(page, 'To do');
    const index = before.indexOf(title);
    expect(index).toBeGreaterThan(0);
    await handle(page, title).focus();
    await page.keyboard.press('Space');
    await expect(announcer(page)).toHaveText(new RegExp(`^Picked up ${title}\\. To do,`));
    await firstArrow(
      page,
      'ArrowUp',
      new RegExp(`^${title}: To do, position ${index} of ${before.length}\\.$`),
    );
    await page.keyboard.press('Space');
    const expected = [...before];
    expected.splice(index, 1);
    expected.splice(index - 1, 0, title);
    await expect.poll(() => titlesIn(page, 'To do')).toEqual(expected);

    await expectSaved(page, context, 'To do', 'todo');
    await reload(page);
    expect(await titlesIn(page, 'To do')).toEqual(expected);
  });

  test('Escape cancels a keyboard move and saves nothing', async () => {
    const title = 'Migrate blog posts';
    const before = {
      todo: await titlesIn(page, 'To do'),
      progress: await titlesIn(page, 'In progress'),
      done: await titlesIn(page, 'Done'),
    };
    expect(before.progress).toContain(title);

    await handle(page, title).focus();
    await page.keyboard.press('Space');
    await firstArrow(page, 'ArrowRight', new RegExp(`^${title}: Done,`));
    await page.keyboard.press('Escape');
    await expect(announcer(page)).toHaveText(
      new RegExp(`^Cancelled\\. ${title} is back in In progress, position \\d+ of \\d+\\.$`),
    );
    expect(await titlesIn(page, 'In progress')).toEqual(before.progress);
    expect(await titlesIn(page, 'Done')).toEqual(before.done);

    await reload(page);
    expect(await titlesIn(page, 'To do')).toEqual(before.todo);
    expect(await titlesIn(page, 'In progress')).toEqual(before.progress);
    expect(await titlesIn(page, 'Done')).toEqual(before.done);
  });

  test('the Move to menu puts a Task at the bottom of the chosen column and persists', async () => {
    const title = 'Draft launch announcement';
    const done = await titlesIn(page, 'Done');
    expect(await titlesIn(page, 'To do')).toContain(title);

    await card(page, title).getByRole('button', { name: 'Move to…' }).click();
    await expect(page.getByRole('menu', { name: `Move ${title} to` })).toBeVisible();
    // The column it is in cannot be chosen.
    await expect(page.getByRole('menuitem', { name: 'To do' })).toBeDisabled();
    await page.getByRole('menuitem', { name: 'Done' }).click();

    await expect.poll(() => titlesIn(page, 'Done')).toEqual([...done, title]);
    await expect(announcer(page)).toHaveText(`Moved ${title} to Done.`);
    await expectSaved(page, context, 'Done', 'done');
    await reload(page);
    expect(await titlesIn(page, 'Done')).toEqual([...done, title]);
    expect(await titlesIn(page, 'To do')).not.toContain(title);
  });

  test('a failed move rolls back and shows an error', async () => {
    const title = 'Redesign pricing page';
    const progress = await titlesIn(page, 'In progress');
    const done = await titlesIn(page, 'Done');
    expect(progress).toContain(title);

    // Hold the Server Action request so the optimistic state can be seen, then abort it.
    const { promise: gate, resolve: release } = Promise.withResolvers<void>();
    await page.route('**/*', async (route) => {
      const request = route.request();
      if (request.method() === 'POST' && 'next-action' in request.headers()) {
        await gate;
        await route.abort();
      } else {
        await route.fallback();
      }
    });

    await card(page, title).getByRole('button', { name: 'Move to…' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    // The Task moves at once, before the server has answered...
    await expect.poll(() => titlesIn(page, 'Done')).toEqual([...done, title]);
    const stored = await rest(context, `tasks?title=eq.${encodeURIComponent(title)}&select=status`);
    expect(stored.body).toEqual([{ status: 'in_progress' }]);

    // ...and goes back, with an error, when the request fails.
    release();
    await expect.poll(() => titlesIn(page, 'In progress')).toEqual(progress);
    expect(await titlesIn(page, 'Done')).toEqual(done);
    await expect(
      page.getByRole('region', { name: 'Notifications' }).getByRole('alert'),
    ).toContainText('Could not move the task');

    await page.unroute('**/*');
    await reload(page);
    expect(await titlesIn(page, 'In progress')).toEqual(progress);
    expect(await titlesIn(page, 'Done')).toEqual(done);
  });

  test('at 375px the page does not scroll sideways, the Board does, and the menu moves a Task', async () => {
    await page.setViewportSize({ width: 375, height: 667 });
    await reload(page);

    const sizes = await page.evaluate(() => {
      const board = document.querySelector('[aria-label="Board columns"]');
      return {
        pageScroll: document.documentElement.scrollWidth,
        pageClient: document.documentElement.clientWidth,
        boardScroll: board?.scrollWidth ?? 0,
        boardClient: board?.clientWidth ?? 0,
      };
    });
    expect(sizes.pageScroll).toBeLessThanOrEqual(sizes.pageClient);
    expect(sizes.boardScroll).toBeGreaterThan(sizes.boardClient);

    const title = 'Write alt text for hero images';
    const done = await titlesIn(page, 'Done');
    expect(await titlesIn(page, 'In progress')).toContain(title);
    await card(page, title).getByRole('button', { name: 'Move to…' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await expect.poll(() => titlesIn(page, 'Done')).toEqual([...done, title]);
    await expectSaved(page, context, 'Done', 'done');
    await reload(page);
    expect(await titlesIn(page, 'Done')).toEqual([...done, title]);
  });

  test('a real touch drag moves a Task', async ({ browser }) => {
    const touchContext = await browser.newContext({
      storageState: await context.storageState(),
      hasTouch: true,
      isMobile: true,
      viewport: { width: 375, height: 667 },
    });
    try {
      const touchPage = await touchContext.newPage();
      await touchPage.goto(page.url());
      await expect(touchPage.getByRole('heading', { level: 1 })).toBeVisible();
      await touchPage.waitForLoadState('networkidle');

      // Drag the first card of To do to below the last card of the same column.
      const before = await titlesIn(touchPage, 'To do');
      expect(before.length).toBeGreaterThan(1);
      const [first, ...rest] = before;
      await handle(touchPage, first).scrollIntoViewIfNeeded();
      const grab = await handle(touchPage, first).boundingBox();
      const target = await belowLastCard(touchPage, 'To do');
      if (!grab) throw new Error('No handle');
      const from = { x: grab.x + grab.width / 2, y: grab.y + grab.height / 2 };

      const cdp = await touchContext.newCDPSession(touchPage);
      const touch = (
        type: 'touchStart' | 'touchMove' | 'touchEnd',
        point?: { x: number; y: number },
      ) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: point ? [{ x: point.x, y: point.y }] : [],
        });
      await touch('touchStart', from);
      for (let step = 1; step <= 20; step++) {
        await touch('touchMove', {
          x: from.x + ((target.x - from.x) * step) / 20,
          y: from.y + ((target.y - from.y) * step) / 20,
        });
      }
      await touch('touchEnd');

      await expect.poll(() => titlesIn(touchPage, 'To do')).toEqual([...rest, first]);
      await expectSaved(touchPage, context, 'To do', 'todo');
      await reload(touchPage);
      expect(await titlesIn(touchPage, 'To do')).toEqual([...rest, first]);
    } finally {
      await touchContext.close();
    }
  });
});
