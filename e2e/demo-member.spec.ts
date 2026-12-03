import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { rest, SANDBOX_PROJECT, startDemo } from './demo';

const SEEDED_TASKS = {
  'To do': [
    'Fix broken checkout redirect',
    'Draft launch announcement',
    'Audit image sizes',
    'Collect customer quotes',
  ],
  'In progress': ['Redesign pricing page', 'Migrate blog posts', 'Write alt text for hero images'],
  Done: ['Set up analytics', 'Choose a hosting provider'],
};
const ALL_TASKS = Object.values(SEEDED_TASKS).flat();

const column = (page: Page, name: 'To do' | 'In progress' | 'Done') =>
  page.getByRole('region', { name: new RegExp(`^${name}\\b`) });
const card = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 4, name: title }) });
const membersPanel = (page: Page) => page.getByRole('region', { name: /^Members/ });
const memberRow = (page: Page, name: string) =>
  membersPanel(page).getByRole('listitem').filter({ hasText: name });

/** The Project's Members as the database returns them to this visitor. */
async function memberRows(context: BrowserContext, projectId: string) {
  const { body } = await rest(context, `members?project_id=eq.${projectId}&select=user_id,role`);
  return body as Array<{ user_id: string; role: string }>;
}

test.describe('Demo Session as Member', () => {
  test.describe.configure({ mode: 'serial' });

  let memberContext: BrowserContext;
  let member: Page;
  let memberProject: string;
  let ownerContext: BrowserContext;
  let owner: Page;
  let ownerProject: string;

  test.beforeAll(async ({ browser }) => {
    memberContext = await browser.newContext();
    member = await memberContext.newPage();
    memberProject = await startDemo(member, 'member');
    ownerContext = await browser.newContext();
    owner = await ownerContext.newPage();
    ownerProject = await startDemo(owner, 'owner');
  });

  test.afterAll(async () => {
    await memberContext?.close();
    await ownerContext?.close();
  });

  test('shows the seeded Project with the Board and Members, and no Owner-only controls', async () => {
    await member.goto(`/projects/${memberProject}`);
    await member.waitForLoadState('networkidle');
    await expect(member.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
    await expect(member.getByText('Member', { exact: true }).first()).toBeVisible();
    await expect(member.getByText('Owner', { exact: true })).toHaveCount(1); // Alex's badge only

    for (const [name, titles] of Object.entries(SEEDED_TASKS)) {
      const col = column(member, name as keyof typeof SEEDED_TASKS);
      await expect(col.getByRole('heading', { level: 4 })).toHaveText(titles);
    }
    await expect(member.getByRole('heading', { level: 4 })).toHaveCount(ALL_TASKS.length);

    await expect(memberRow(member, 'Alex Rivera')).toContainText('Owner');
    await expect(memberRow(member, 'Guest (you)')).toContainText('Member');
    await expect(memberRow(member, 'Sam Okafor')).toContainText('Member');
    await expect(memberRow(member, 'Priya Nair')).toContainText('Member');
    await expect(membersPanel(member).getByRole('listitem')).toHaveCount(4);
    await expect(membersPanel(member)).not.toContainText('Jordan');

    await expect(member.getByRole('button', { name: 'Delete project' })).toHaveCount(0);
    await expect(member.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
  });

  test('the visitor is the Assignee of exactly Draft launch announcement', async () => {
    const assigned = member.getByRole('img', { name: 'Guest' });
    await expect(assigned).toHaveCount(1);
    await expect(
      card(member, 'Draft launch announcement').getByRole('img', { name: 'Guest' }),
    ).toBeVisible();
  });

  test('the home page lists the Project with its open and Overdue counts', async () => {
    await member.goto('/');
    await member.waitForLoadState('networkidle');
    const cards = member.getByRole('main').getByRole('heading', { level: 2 });
    await expect(cards).toHaveText([SANDBOX_PROJECT]);
    const item = member.getByRole('listitem').filter({ hasText: SANDBOX_PROJECT });
    await expect(item).toContainText('7 open');
    await expect(item).toContainText('1 overdue');
  });

  test('the database rejects what a Member may not do', async () => {
    const rows = await memberRows(memberContext, memberProject);
    expect(rows).toHaveLength(4);
    const ownerRow = rows.find((row) => row.role === 'owner')!;
    const others = rows.filter((row) => row.role === 'member');
    expect(others).toHaveLength(3);
    const other = others[0];

    // Deleting the Project, another Member and the Owner matches no row (RLS filters silently).
    expect(
      await rest(memberContext, `projects?id=eq.${memberProject}`, { method: 'DELETE' }),
    ).toEqual({
      status: 200,
      body: [],
    });
    expect(
      await rest(
        memberContext,
        `members?project_id=eq.${memberProject}&user_id=eq.${other.user_id}`,
        {
          method: 'DELETE',
        },
      ),
    ).toEqual({ status: 200, body: [] });
    expect(
      await rest(
        memberContext,
        `members?project_id=eq.${memberProject}&user_id=eq.${ownerRow.user_id}`,
        {
          method: 'DELETE',
        },
      ),
    ).toEqual({ status: 200, body: [] });

    // Writes the role has no grant for are refused with an error status.
    const insert = await rest(memberContext, 'members', {
      method: 'POST',
      body: {
        project_id: memberProject,
        user_id: 'dea00000-0000-4000-8000-000000000004',
        role: 'member',
      },
    });
    expect(insert.status).toBeGreaterThanOrEqual(400);
    const takeOver = await rest(memberContext, `projects?id=eq.${memberProject}`, {
      method: 'PATCH',
      body: { owner_id: other.user_id },
    });
    expect(takeOver.status).toBeGreaterThanOrEqual(400);
    const promote = await rest(memberContext, `members?project_id=eq.${memberProject}`, {
      method: 'PATCH',
      body: { role: 'owner' },
    });
    expect(promote.status).toBeGreaterThanOrEqual(400);

    // Nothing changed: the Project, the Owner and the Members are all still there.
    expect(await memberRows(memberContext, memberProject)).toEqual(rows);
    await member.goto(`/projects/${memberProject}`);
    await member.waitForLoadState('networkidle');
    await expect(member.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
    await expect(membersPanel(member).getByRole('listitem')).toHaveCount(4);
    await expect(memberRow(member, 'Alex Rivera')).toContainText('Owner');
    await expect(memberRow(member, 'Sam Okafor')).toBeVisible();
  });

  test('a Member can rename the Project', async () => {
    await member.getByRole('button', { name: 'Edit', exact: true }).click();
    const dialog = member.getByRole('dialog', { name: 'Edit project' });
    await dialog.getByLabel('Name').fill('Website relaunch (renamed)');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog).toBeHidden();
    await expect(
      member.getByRole('heading', { level: 1, name: 'Website relaunch (renamed)' }),
    ).toBeVisible();
  });

  test('a Member can invite the hinted sample teammate, and still cannot remove anyone', async () => {
    await expect(
      membersPanel(member).getByText('Try jordan@demo.invalid', { exact: false }),
    ).toBeVisible();
    await membersPanel(member).getByLabel('Invite by email').fill('jordan@demo.invalid');
    await membersPanel(member).getByRole('button', { name: 'Invite' }).click();
    await expect(membersPanel(member).getByRole('status')).toHaveText('Added to the project.');
    await expect(memberRow(member, 'Jordan Meyer')).toContainText('Member');
    await expect(membersPanel(member).getByRole('listitem')).toHaveCount(5);
    await expect(member.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
    expect(await memberRows(memberContext, memberProject)).toHaveLength(5);
  });

  test('a Member can create, edit and delete a Task', async () => {
    await member.getByRole('button', { name: 'New task', exact: true }).click();
    const create = member.getByRole('dialog', { name: 'New task' });
    await create.getByLabel('Title').fill('Check the footer links');
    await create.getByRole('button', { name: 'Create task' }).click();
    await expect(create).toBeHidden();
    await expect(
      column(member, 'To do').getByRole('heading', { level: 4, name: 'Check the footer links' }),
    ).toBeVisible();
    await expect(column(member, 'To do').getByRole('heading', { level: 4 })).toHaveCount(5);

    await member.getByRole('button', { name: 'Edit Check the footer links' }).click();
    const edit = member.getByRole('dialog', { name: 'Edit task' });
    await edit.getByLabel('Title').fill('Check the header links');
    await edit.getByLabel('Priority').selectOption('High');
    await edit.getByRole('button', { name: 'Save changes' }).click();
    await expect(edit).toBeHidden();
    const edited = card(member, 'Check the header links');
    await expect(edited).toContainText('High priority');
    await expect(
      member.getByRole('heading', { level: 4, name: 'Check the footer links' }),
    ).toHaveCount(0);

    await member.getByRole('button', { name: 'Edit Check the header links' }).click();
    const remove = member.getByRole('dialog', { name: 'Edit task' });
    await remove.getByRole('button', { name: 'Delete', exact: true }).click();
    await remove.getByRole('button', { name: 'Delete task' }).click();
    await expect(remove).toBeHidden();
    await expect(
      member.getByRole('heading', { level: 4, name: 'Check the header links' }),
    ).toHaveCount(0);
    await expect(member.getByRole('heading', { level: 4 })).toHaveCount(ALL_TASKS.length);
  });

  test('a Member can move a Task with the Move to menu, and the move is saved', async () => {
    await card(member, 'Fix broken checkout redirect')
      .getByRole('button', { name: 'Move to…' })
      .click();
    await member.getByRole('menuitem', { name: 'Done' }).click();
    await expect(
      column(member, 'Done').getByRole('heading', {
        level: 4,
        name: 'Fix broken checkout redirect',
      }),
    ).toBeVisible();

    await member.reload();
    await member.waitForLoadState('networkidle');
    await expect(
      column(member, 'Done').getByRole('heading', {
        level: 4,
        name: 'Fix broken checkout redirect',
      }),
    ).toBeVisible();
    await expect(column(member, 'To do').getByRole('heading', { level: 4 })).toHaveCount(3);
  });

  test('the home page counts follow the change: the Overdue Task is Done', async () => {
    await member.goto('/');
    await member.waitForLoadState('networkidle');
    const item = member.getByRole('listitem').filter({ hasText: 'Website relaunch (renamed)' });
    await expect(item).toContainText('6 open');
    await expect(item).toContainText('0 overdue');
  });

  test('two Demo Sessions are isolated from each other', async () => {
    expect(ownerProject).not.toBe(memberProject);

    for (const [page, name] of [
      [member, 'Website relaunch (renamed)'],
      [owner, SANDBOX_PROJECT],
    ] as const) {
      await page.goto('/');
      const headings = page.getByRole('main').getByRole('heading', { level: 2 });
      await expect(headings).toHaveText([name]);
      await expect(page.getByRole('link', { name })).toHaveAttribute(
        'href',
        `/projects/${page === member ? memberProject : ownerProject}`,
      );
    }

    // The Owner's token reads nothing of the Member's Project over REST, and vice versa.
    for (const [context, theirs] of [
      [ownerContext, memberProject],
      [memberContext, ownerProject],
    ] as const) {
      for (const path of [
        `projects?id=eq.${theirs}`,
        `tasks?project_id=eq.${theirs}`,
        `members?project_id=eq.${theirs}`,
      ]) {
        expect(await rest(context, path), path).toEqual({ status: 200, body: [] });
      }
    }

    // Neither can open the other's page, and the Owner's Board has none of the Member's changes.
    await owner.goto(`/projects/${memberProject}`);
    await expect(owner.getByRole('heading', { level: 1, name: 'Project not found' })).toBeVisible();
    await member.goto(`/projects/${ownerProject}`);
    await expect(
      member.getByRole('heading', { level: 1, name: 'Project not found' }),
    ).toBeVisible();

    await owner.goto(`/projects/${ownerProject}`);
    await expect(owner.getByRole('heading', { level: 1, name: SANDBOX_PROJECT })).toBeVisible();
    await expect(owner.getByRole('heading', { level: 4 })).toHaveCount(ALL_TASKS.length);
    await expect(
      column(owner, 'To do').getByRole('heading', {
        level: 4,
        name: 'Fix broken checkout redirect',
      }),
    ).toBeVisible();
    await expect(membersPanel(owner).getByRole('listitem')).toHaveCount(4);
    await expect(membersPanel(owner)).not.toContainText('Jordan');
  });
});
