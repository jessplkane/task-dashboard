import { describe, expect, test } from 'vitest';
import { countOverdue, isOverdue, localDateString } from './overdue';

const TODAY = '2026-12-02';

describe('isOverdue', () => {
  test('is true for a Deadline yesterday', () => {
    expect(isOverdue({ deadline: '2026-12-01', status: 'todo' }, TODAY)).toBe(true);
  });

  test('is false for a Deadline today: the Task is due, not late', () => {
    expect(isOverdue({ deadline: '2026-12-02', status: 'todo' }, TODAY)).toBe(false);
  });

  test('is false for a Deadline tomorrow', () => {
    expect(isOverdue({ deadline: '2026-12-03', status: 'todo' }, TODAY)).toBe(false);
  });

  test('is false for a Done Task, however old its Deadline', () => {
    expect(isOverdue({ deadline: '2020-01-01', status: 'done' }, TODAY)).toBe(false);
  });

  test('is true for an in-progress Task past its Deadline', () => {
    expect(isOverdue({ deadline: '2026-12-01', status: 'in_progress' }, TODAY)).toBe(true);
  });

  test('is false for a Task with no Deadline', () => {
    expect(isOverdue({ deadline: null, status: 'todo' }, TODAY)).toBe(false);
  });

  test('compares across month and year boundaries', () => {
    expect(isOverdue({ deadline: '2026-11-30', status: 'todo' }, '2026-12-01')).toBe(true);
    expect(isOverdue({ deadline: '2025-12-31', status: 'todo' }, '2026-01-01')).toBe(true);
    expect(isOverdue({ deadline: '2026-01-01', status: 'todo' }, '2025-12-31')).toBe(false);
  });
});

describe('countOverdue', () => {
  test('counts yesterday, ignores today, tomorrow, Done and undated', () => {
    const tasks = [
      { deadline: '2026-12-01', status: 'todo' as const },
      { deadline: '2026-12-02', status: 'todo' as const },
      { deadline: '2026-12-03', status: 'todo' as const },
      { deadline: '2026-11-01', status: 'done' as const },
      { deadline: null, status: 'in_progress' as const },
      { deadline: '2026-10-01', status: 'in_progress' as const },
    ];
    expect(countOverdue(tasks, TODAY)).toBe(2);
  });

  test('is zero for no Tasks', () => {
    expect(countOverdue([], TODAY)).toBe(0);
  });
});

describe('localDateString', () => {
  test('uses the local calendar date, late in the evening and just after midnight', () => {
    // Built from local components, so these hold in any timezone the tests run in.
    expect(localDateString(new Date(2026, 11, 2, 23, 59, 59))).toBe('2026-12-02');
    expect(localDateString(new Date(2026, 11, 3, 0, 0, 1))).toBe('2026-12-03');
  });

  test('zero-pads month and day', () => {
    expect(localDateString(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
  });
});
