import { describe, expect, test } from 'vitest';
import { safeNextPath } from './safe-next-path';

describe('safeNextPath', () => {
  test('keeps same-origin paths with query strings', () => {
    expect(safeNextPath('/projects/abc?tab=members')).toBe('/projects/abc?tab=members');
  });

  test.each([
    ['missing', undefined],
    ['empty', ''],
    ['absolute URL', 'https://evil.example'],
    ['protocol-relative URL', '//evil.example'],
    ['backslash host', '/\\evil.example'],
    ['tab-smuggled protocol-relative URL', '/\t/evil.example'],
    ['relative path', 'projects'],
  ])('falls back to / for %s', (_name, value) => {
    expect(safeNextPath(value)).toBe('/');
  });
});
