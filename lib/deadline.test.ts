import { describe, expect, test } from 'vitest';
import { deadlineDisplay, formatDeadline } from './deadline';

const TODAY = '2026-12-02';

describe('deadlineDisplay', () => {
  test('marks a Task due yesterday as Overdue', () => {
    expect(deadlineDisplay({ deadline: '2026-12-01', status: 'todo' }, TODAY)).toEqual({
      text: '1 Dec 2026',
      overdue: true,
    });
  });

  test('does not mark a Task due today', () => {
    expect(deadlineDisplay({ deadline: '2026-12-02', status: 'todo' }, TODAY)).toEqual({
      text: '2 Dec 2026',
      overdue: false,
    });
  });

  test('does not mark a Task due tomorrow', () => {
    expect(deadlineDisplay({ deadline: '2026-12-03', status: 'in_progress' }, TODAY)).toEqual({
      text: '3 Dec 2026',
      overdue: false,
    });
  });

  test('does not mark a Done Task, however old its Deadline', () => {
    expect(deadlineDisplay({ deadline: '2026-01-01', status: 'done' }, TODAY)).toEqual({
      text: '1 Jan 2026',
      overdue: false,
    });
  });

  test('shows the date but no Overdue style until the local date is known', () => {
    expect(deadlineDisplay({ deadline: '2020-01-01', status: 'todo' }, null)).toEqual({
      text: '1 Jan 2020',
      overdue: false,
    });
  });

  test('shows nothing for a Task with no Deadline', () => {
    expect(deadlineDisplay({ deadline: null, status: 'todo' }, TODAY)).toBeNull();
  });
});

describe('formatDeadline', () => {
  test('drops leading zeros and names the month', () => {
    expect(formatDeadline('2026-03-05')).toBe('5 Mar 2026');
    expect(formatDeadline('2026-12-31')).toBe('31 Dec 2026');
  });
});
