import { describe, expect, test } from 'vitest';
import { PROJECT_DESCRIPTION_MAX, PROJECT_NAME_MAX, parseProjectInput } from './project-input';

describe('parseProjectInput', () => {
  test('trims the name and the description', () => {
    expect(parseProjectInput('  Launch plan  ', '  Ship it.  ')).toEqual({
      ok: true,
      value: { name: 'Launch plan', description: 'Ship it.' },
    });
  });

  test('turns a blank or missing description into null', () => {
    expect(parseProjectInput('Launch', '   ')).toEqual({
      ok: true,
      value: { name: 'Launch', description: null },
    });
    expect(parseProjectInput('Launch', null)).toEqual({
      ok: true,
      value: { name: 'Launch', description: null },
    });
  });

  test('rejects a blank, whitespace-only or non-string name', () => {
    for (const name of ['', '   ', '\t\n', null, undefined, 42]) {
      expect(parseProjectInput(name, '')).toEqual({ ok: false, errors: { name: 'Enter a name.' } });
    }
  });

  test('accepts a name of exactly the maximum length and rejects one more', () => {
    expect(parseProjectInput('a'.repeat(PROJECT_NAME_MAX), '').ok).toBe(true);
    const result = parseProjectInput('a'.repeat(PROJECT_NAME_MAX + 1), '');
    expect(result.ok).toBe(false);
  });

  test('measures length in code points, as Postgres does', () => {
    expect(parseProjectInput('😀'.repeat(PROJECT_NAME_MAX), '').ok).toBe(true);
    expect(parseProjectInput('😀'.repeat(PROJECT_NAME_MAX + 1), '').ok).toBe(false);
  });

  test('applies the length limit after trimming', () => {
    expect(parseProjectInput(` ${'a'.repeat(PROJECT_NAME_MAX)} `, '').ok).toBe(true);
  });

  test('rejects an over-long description, with the name still valid', () => {
    const result = parseProjectInput('Launch', 'a'.repeat(PROJECT_DESCRIPTION_MAX + 1));
    expect(result).toMatchObject({ ok: false, errors: { description: expect.any(String) } });
    if (!result.ok) expect(result.errors.name).toBeUndefined();
  });

  test('reports both field errors together', () => {
    const result = parseProjectInput('', 'a'.repeat(PROJECT_DESCRIPTION_MAX + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['description', 'name']);
  });
});
