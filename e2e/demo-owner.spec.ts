import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { rest, SANDBOX_PROJECT, startDemo } from './demo';

// One Demo Session as Owner, shared by the tests below in order: each builds on the Project the
// one before left behind (the invite, then the removal, then deleting the Project).

const JORDAN_ID = 'dea00000-0000-4000-8000-000000000004';
const OVERDUE_TASK = 'Fix broken checkout redirect';
const DONE_PAST_TASK = 'Set up analytics';
const ASSIGN_TASK = 'Audit image sizes';

/** A calendar date `offset` days from today, as the date input and the database write it. */
function isoDate(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const column = (page: Page, label: string) => page.getByRole('region', { name: label });
const card = (page: Page, title: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 4, name: title, exact: true }) });
const members = (page: Page) => page.getByRole('region', { name: 'Members' });
const dialog = (page: Page) => page.getByRole('dialog');

async function titlesIn(page: Page, label: string): Promise<string[]> {
  return column(page, label).getByRole('heading', { level: 4 }).allTextContents();
}

async function reload(page: Page) {
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/** A Task's row as the database has it, found by title. */
async function taskRow(context: BrowserContext, title: string) {
  const { status, body } = await rest(
    context,
    `tasks?select=id,title,priority,deadline,assignee_id&title=eq.${encodeURIComponent(title)}`,
  );
  expect(status).toBe(200);
  const rows = body as Array<{
    id: string;
    title: string;
    priority: string;
    deadline: string | null;
    assignee_id: string | null;
  }>;
  expect(rows).toHaveLength(1);
  return rows[0];
}

test.describe.configure({ mode: 'serial' });

test.describe('Demo Session as Owner', () => {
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

  test('shows the Owner controls', async () => {
    await expect(page.getByRole('button', { name: 'Delete project' })).toBeVisible();
    for (const name of ['Alex Rivera', 'Sam Okafor', 'Priya Nair']) {
      await expect(members(page).getByRole('button', { name: `Remove ${name}` })).toBeVisible();
    }
    // The Owner's own row has no Remove control.
    await expect(members(page).getByRole('button', { name: /^Remove / })).toHaveCount(3);
    await expect(members(page).getByRole('listitem')).toHaveCount(4);
  });

  test('marks only the seeded past-due open Task Overdue', async () => {
    await expect(page.getByText('Overdue', { exact: true })).toHaveCount(1);
    await expect(card(page, OVERDUE_TASK).getByText('Overdue', { exact: true })).toBeVisible();
    // 'Set up analytics' was due two days ago but is Done.
    await expect(card(page, DONE_PAST_TASK).getByText(/^Due /)).toBeVisible();
    await expect(card(page, DONE_PAST_TASK).getByText('Overdue')).toHaveCount(0);
  });

  test('refuses a blank title and creates nothing', async () => {
    const before = await titlesIn(page, 'To do');
    await page.getByRole('button', { name: 'New task' }).click();
    await expect(dialog(page)).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Create task' }).click();
    await expect(dialog(page).getByText('Enter a title.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toBeHidden();
    expect(await titlesIn(page, 'To do')).toEqual(before);
    await reload(page);
    expect(await titlesIn(page, 'To do')).toEqual(before);
  });

  test('creates a Task at the bottom of To do, and edits it', async () => {
    const before = await titlesIn(page, 'To do');
    await page.getByRole('button', { name: 'New task' }).click();
    await dialog(page).getByLabel('Title').fill('Write release notes');
    await dialog(page).getByRole('button', { name: 'Create task' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect.poll(() => titlesIn(page, 'To do')).toEqual([...before, 'Write release notes']);

    await reload(page);
    expect(await titlesIn(page, 'To do')).toEqual([...before, 'Write release notes']);

    const due = isoDate(7);
    await page.getByRole('button', { name: 'Edit Write release notes' }).click();
    await dialog(page).getByLabel('Title').fill('Write the release notes');
    await dialog(page).getByLabel('Priority').selectOption('High');
    await dialog(page).getByLabel('Deadline').fill(due);
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();

    const edited = card(page, 'Write the release notes');
    await expect(edited).toBeVisible();
    await expect(edited.getByText('High priority')).toBeVisible();
    await expect(edited.locator('time')).toHaveAttribute('datetime', due);
    await expect(edited.getByText('Overdue')).toHaveCount(0);

    const row = await taskRow(context, 'Write the release notes');
    expect(row).toMatchObject({ priority: 'high', deadline: due });
    // Editing keeps the Task's place in the column.
    await reload(page);
    expect((await titlesIn(page, 'To do')).at(-1)).toBe('Write the release notes');
  });

  test('marks an edited past deadline Overdue until the Task is Done', async () => {
    await page.getByRole('button', { name: 'Edit Write the release notes' }).click();
    await dialog(page).getByLabel('Deadline').fill(isoDate(-1));
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(
      card(page, 'Write the release notes').getByText('Overdue', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Overdue', { exact: true })).toHaveCount(2);

    await page.getByRole('button', { name: 'Edit Write the release notes' }).click();
    await dialog(page).getByLabel('Status').selectOption('Done');
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(
      column(page, 'Done').getByRole('heading', { name: 'Write the release notes' }),
    ).toBeVisible();
    await expect(page.getByText('Overdue', { exact: true })).toHaveCount(1);
  });

  test('assigns a Task to a Member', async () => {
    await page.getByRole('button', { name: `Edit ${ASSIGN_TASK}` }).click();
    await dialog(page).getByLabel('Assignee').selectOption('Priya Nair');
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(card(page, ASSIGN_TASK).getByRole('img', { name: 'Priya Nair' })).toBeVisible();

    const priya = (await taskRow(context, ASSIGN_TASK)).assignee_id;
    expect(priya).toMatch(/^[0-9a-f-]{36}$/);
    // Put it back so later tests start from an unassigned Task.
    await page.getByRole('button', { name: `Edit ${ASSIGN_TASK}` }).click();
    await dialog(page).getByLabel('Assignee').selectOption('Unassigned');
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(card(page, ASSIGN_TASK).getByRole('img')).toHaveCount(0);
    expect((await taskRow(context, ASSIGN_TASK)).assignee_id).toBeNull();
  });

  test('deletes a Task only after the confirmation, and Keep task keeps the edits', async () => {
    await page.getByRole('button', { name: 'New task' }).click();
    await dialog(page).getByLabel('Title').fill('Throwaway task');
    await dialog(page).getByRole('button', { name: 'Create task' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(card(page, 'Throwaway task')).toBeVisible();

    await page.getByRole('button', { name: 'Edit Throwaway task' }).click();
    await dialog(page).getByLabel('Title').fill('Throwaway task, edited');
    await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(dialog(page).getByText('This cannot be undone.')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Keep task' }).click();
    await expect(dialog(page).getByLabel('Title')).toHaveValue('Throwaway task, edited');
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(card(page, 'Throwaway task')).toBeVisible();

    await page.getByRole('button', { name: 'Edit Throwaway task' }).click();
    await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click();
    await dialog(page).getByRole('button', { name: 'Delete task' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(card(page, 'Throwaway task')).toHaveCount(0);
    await reload(page);
    await expect(card(page, 'Throwaway task')).toHaveCount(0);
  });

  test('the database refuses an Assignee who is not a Member', async () => {
    const before = await taskRow(context, ASSIGN_TASK);
    const refused = await rest(context, `tasks?id=eq.${before.id}`, {
      method: 'PATCH',
      body: { assignee_id: JORDAN_ID },
    });
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({ code: '23503' });
    expect(await taskRow(context, ASSIGN_TASK)).toEqual(before);
    await reload(page);
    await expect(card(page, ASSIGN_TASK).getByRole('img')).toHaveCount(0);
  });

  test('invites the hinted teammate and refuses unknown and existing addresses', async () => {
    const panel = members(page);
    const email = panel.getByLabel('Invite by email');
    await expect(panel.getByText('Try jordan@demo.invalid.', { exact: false })).toBeVisible();

    await email.fill('nobody@demo.invalid');
    await panel.getByRole('button', { name: 'Invite' }).click();
    await expect(panel.getByText('No user has that email address.')).toBeVisible();

    await email.fill('sam@demo.invalid');
    await panel.getByRole('button', { name: 'Invite' }).click();
    await expect(panel.getByText('That user is already a member of this project.')).toBeVisible();
    await expect(panel.getByRole('listitem')).toHaveCount(4);

    await email.fill('  JORDAN@Demo.Invalid  ');
    await panel.getByRole('button', { name: 'Invite' }).click();
    await expect(panel.getByText('Added to the project.')).toBeVisible();
    await expect(panel.getByRole('listitem')).toHaveCount(5);
    const jordan = panel.getByRole('listitem').filter({ hasText: 'Jordan Meyer' });
    await expect(jordan).toContainText('jordan@demo.invalid');
    await expect(jordan).toContainText('Member');
    await expect(
      panel.getByText('In the demo, only the sample teammates', { exact: false }),
    ).toHaveCount(0);

    await reload(page);
    await expect(members(page).getByRole('listitem')).toHaveCount(5);
    await expect(members(page).getByRole('button', { name: 'Remove Jordan Meyer' })).toBeVisible();
  });

  test('the same Assignee update succeeds once he is a Member', async () => {
    const before = await taskRow(context, ASSIGN_TASK);
    const accepted = await rest(context, `tasks?id=eq.${before.id}`, {
      method: 'PATCH',
      body: { assignee_id: JORDAN_ID },
    });
    expect(accepted.status).toBe(200);
    expect((await taskRow(context, ASSIGN_TASK)).assignee_id).toBe(JORDAN_ID);
    await reload(page);
    await expect(card(page, ASSIGN_TASK).getByRole('img', { name: 'Jordan Meyer' })).toBeVisible();
  });

  test('removing a Member needs the confirmation, and unassigns his Tasks', async () => {
    await members(page).getByRole('button', { name: 'Remove Jordan Meyer' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Remove Jordan Meyer?' })).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(members(page).getByRole('listitem')).toHaveCount(5);
    expect((await taskRow(context, ASSIGN_TASK)).assignee_id).toBe(JORDAN_ID);

    await members(page).getByRole('button', { name: 'Remove Jordan Meyer' }).click();
    await dialog(page).getByRole('button', { name: 'Remove member' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(members(page).getByRole('listitem')).toHaveCount(4);
    await expect(
      members(page).getByRole('listitem').filter({ hasText: 'Jordan Meyer' }),
    ).toHaveCount(0);

    await reload(page);
    await expect(members(page).getByRole('listitem')).toHaveCount(4);
    await expect(card(page, ASSIGN_TASK)).toBeVisible();
    await expect(card(page, ASSIGN_TASK).getByRole('img')).toHaveCount(0);
    expect((await taskRow(context, ASSIGN_TASK)).assignee_id).toBeNull();
    // He can be invited again: the hint is back.
    await expect(
      members(page).getByText('Try jordan@demo.invalid.', { exact: false }),
    ).toBeVisible();
  });

  test('renames the Project, then deletes it after typing its name', async () => {
    const renamed = `${SANDBOX_PROJECT} v2`;
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await dialog(page).getByLabel('Name').fill(renamed);
    await dialog(page).getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: renamed })).toBeVisible();
    await reload(page);
    await expect(page.getByRole('heading', { level: 1, name: renamed })).toBeVisible();

    await page.getByRole('button', { name: 'Delete project' }).click();
    const confirm = dialog(page).getByRole('button', { name: 'Delete project' });
    const field = dialog(page).getByLabel(`Type “${renamed}” to confirm`);
    // The old name is not the name any more.
    await field.fill(SANDBOX_PROJECT);
    await expect(confirm).toBeDisabled();
    await field.fill(renamed);
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await page.waitForURL((url) => url.pathname === '/');
    await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('link', { name: renamed })).toHaveCount(0);
    await expect(page.getByRole('link', { name: SANDBOX_PROJECT })).toHaveCount(0);

    const gone = await rest(context, `projects?id=eq.${projectId}&select=id`);
    expect(gone).toEqual({ status: 200, body: [] });
    await page.goto(`/projects/${projectId}`);
    await expect(page.getByRole('heading', { level: 1, name: renamed })).toHaveCount(0);
  });
});
