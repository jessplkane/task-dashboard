import { describe, expect, test } from 'vitest';
import { parseDemoRole } from './demo';

describe('parseDemoRole', () => {
  test('accepts exactly the two roles', () => {
    expect(parseDemoRole('owner')).toBe('owner');
    expect(parseDemoRole('member')).toBe('member');
  });

  test('rejects anything else, including near misses and non-strings', () => {
    for (const value of [
      'Owner',
      ' member',
      'admin',
      '',
      null,
      undefined,
      1,
      new File([], 'owner'),
    ]) {
      expect(parseDemoRole(value)).toBeNull();
    }
  });
});
