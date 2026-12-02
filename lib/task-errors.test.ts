import { describe, expect, test } from 'vitest';
import { taskFailureFromCode } from './task-errors';

describe('taskFailureFromCode', () => {
  test('names the foreign key and RLS errors', () => {
    expect(taskFailureFromCode('23503')).toBe('assignee-not-member');
    expect(taskFailureFromCode('42501')).toBe('not-a-member');
  });

  test('leaves any other error for the caller to treat as a failure', () => {
    expect(taskFailureFromCode('23514')).toBeNull(); // a CHECK violation
    expect(taskFailureFromCode(undefined)).toBeNull();
  });
});
