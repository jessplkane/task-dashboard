import { describe, expect, test } from 'vitest';
import { TASK_DESCRIPTION_MAX, TASK_TITLE_MAX, parseTaskInput } from './task-input';

const ASSIGNEE = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const valid = {
  title: 'Write the docs',
  description: '',
  status: 'todo',
  priority: 'none',
  deadline: '',
  assigneeId: '',
};

describe('parseTaskInput', () => {
  test('trims text and turns blank optional fields into null', () => {
    expect(parseTaskInput({ ...valid, title: '  Write the docs  ', description: '  \n ' })).toEqual(
      {
        ok: true,
        value: {
          title: 'Write the docs',
          description: null,
          status: 'todo',
          priority: 'none',
          deadline: null,
          assigneeId: null,
        },
      },
    );
  });

  test('keeps a description, Deadline and Assignee', () => {
    expect(
      parseTaskInput({
        ...valid,
        description: ' Cover Invite. ',
        status: 'in_progress',
        priority: 'high',
        deadline: '2026-12-31',
        assigneeId: ASSIGNEE,
      }),
    ).toEqual({
      ok: true,
      value: {
        title: 'Write the docs',
        description: 'Cover Invite.',
        status: 'in_progress',
        priority: 'high',
        deadline: '2026-12-31',
        assigneeId: ASSIGNEE,
      },
    });
  });

  test('rejects a blank, whitespace-only or non-string title', () => {
    for (const title of ['', '   ', '\t\n', null, undefined, 42]) {
      expect(parseTaskInput({ ...valid, title })).toEqual({
        ok: false,
        errors: { title: 'Enter a title.' },
      });
    }
  });

  test('counts the title and description in code points, as Postgres does', () => {
    expect(parseTaskInput({ ...valid, title: '😀'.repeat(TASK_TITLE_MAX) }).ok).toBe(true);
    expect(parseTaskInput({ ...valid, title: '😀'.repeat(TASK_TITLE_MAX + 1) }).ok).toBe(false);
    expect(parseTaskInput({ ...valid, description: 'x'.repeat(TASK_DESCRIPTION_MAX) }).ok).toBe(
      true,
    );
    expect(parseTaskInput({ ...valid, description: 'x'.repeat(TASK_DESCRIPTION_MAX + 1) })).toEqual(
      {
        ok: false,
        errors: { description: `Use ${TASK_DESCRIPTION_MAX} characters or fewer.` },
      },
    );
  });

  test('rejects a status or priority that is not one of the fixed values', () => {
    expect(parseTaskInput({ ...valid, status: 'blocked', priority: 'urgent' })).toEqual({
      ok: false,
      errors: { status: 'Choose a status.', priority: 'Choose a priority.' },
    });
    expect(parseTaskInput({ ...valid, status: undefined }).ok).toBe(false);
  });

  test('rejects a Deadline that is not a real calendar date', () => {
    for (const deadline of ['2026-02-30', '2026-13-01', '2026-12-32', '12/31/2026', '2026-1-5']) {
      expect(parseTaskInput({ ...valid, deadline })).toEqual({
        ok: false,
        errors: { deadline: 'Enter a valid date.' },
      });
    }
  });

  test('accepts 29 February only in a leap year', () => {
    expect(parseTaskInput({ ...valid, deadline: '2028-02-29' }).ok).toBe(true);
    expect(parseTaskInput({ ...valid, deadline: '2027-02-29' }).ok).toBe(false);
  });

  test('rejects an Assignee that is not an id', () => {
    expect(parseTaskInput({ ...valid, assigneeId: 'bob' })).toEqual({
      ok: false,
      errors: { assigneeId: 'Choose a member from the list.' },
    });
  });
});
