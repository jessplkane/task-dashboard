import { describe, expect, test } from 'vitest';
import { isOrderKey, keyAfter, keyBefore, keyBetween } from './ordering';

const isSorted = (keys: string[]) => keys.every((key, i) => i === 0 || keys[i - 1]! < key);

describe('keyAfter', () => {
  test('gives a key for an empty column', () => {
    expect(keyAfter(null)).not.toBe('');
  });

  test('appends: each key sorts after the one before it', () => {
    const keys = [keyAfter(null)];
    for (let i = 0; i < 200; i++) keys.push(keyAfter(keys[keys.length - 1]!));
    expect(isSorted(keys)).toBe(true);
  });

  test('sorts correctly past the point where a key gains a character', () => {
    // Appending 100 keys crosses several integer-part length changes.
    const keys = [keyAfter(null)];
    for (let i = 0; i < 100; i++) keys.push(keyAfter(keys[keys.length - 1]!));
    expect(isSorted(keys)).toBe(true);
    expect([...keys].sort()).toEqual(keys);
  });
});

describe('keyBefore', () => {
  test('sorts before the first key', () => {
    const first = keyAfter(null);
    expect(keyBefore(first) < first).toBe(true);
  });
});

describe('keyBetween', () => {
  test('sorts strictly between two neighbours', () => {
    const a = keyAfter(null);
    const b = keyAfter(a);
    const mid = keyBetween(a, b);
    expect(a < mid && mid < b).toBe(true);
  });

  test('accepts an open end on either side', () => {
    const a = keyAfter(null);
    expect(keyBetween(a, null) > a).toBe(true);
    expect(keyBetween(null, a) < a).toBe(true);
  });

  test('many inserts into one gap stay ordered and distinct', () => {
    const low = keyAfter(null);
    const high = keyAfter(low);

    // Always insert directly after `low`: the gap narrows every time.
    const afterLow: string[] = [];
    let upper = high;
    for (let i = 0; i < 300; i++) {
      const key = keyBetween(low, upper);
      afterLow.push(key);
      upper = key;
    }
    expect(isSorted([low, ...afterLow.reverse(), high])).toBe(true);

    // And always directly before `high`.
    const beforeHigh: string[] = [];
    let lower = low;
    for (let i = 0; i < 300; i++) {
      const key = keyBetween(lower, high);
      beforeHigh.push(key);
      lower = key;
    }
    expect(isSorted([low, ...beforeHigh, high])).toBe(true);
    expect(new Set(beforeHigh).size).toBe(300);
  });

  test('a key keeps its place when more are inserted around it', () => {
    const keys = [keyAfter(null)];
    keys.push(keyAfter(keys[0]!));
    keys.push(keyAfter(keys[1]!));
    keys.splice(1, 0, keyBetween(keys[0]!, keys[1]!));
    keys.splice(3, 0, keyBetween(keys[2]!, keys[3]!));
    expect(isSorted(keys)).toBe(true);
  });

  test('refuses neighbours that are equal or reversed', () => {
    const a = keyAfter(null);
    const b = keyAfter(a);
    expect(() => keyBetween(a, a)).toThrow();
    expect(() => keyBetween(b, a)).toThrow();
  });
});

describe('isOrderKey', () => {
  test('accepts keys the module makes', () => {
    const a = keyAfter(null);
    expect(isOrderKey(a)).toBe(true);
    expect(isOrderKey(keyBetween(a, keyAfter(a)))).toBe(true);
    expect(isOrderKey(keyBefore(a))).toBe(true);
  });

  test('rejects blank, malformed and oversized keys', () => {
    expect(isOrderKey('')).toBe(false);
    expect(isOrderKey('not a key')).toBe(false);
    expect(isOrderKey('a0'.padEnd(500, '1'))).toBe(false);
  });
});
