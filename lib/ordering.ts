import { generateKeyBetween } from 'fractional-indexing';

// Manual Task order is a fractional-indexing key per Task (`tasks.position`): a string that
// sorts bytewise, so a Task can be placed between two others by writing one new key and no
// other row. `tasks.position` is `collate "C"` for that reason, and JavaScript's `<` on
// strings compares the same way for these ASCII keys. The keys come from the maintained
// `fractional-indexing` package (rocicorp) with its default alphabet.
//
// Two Members can generate the same key at once (both append to the same column). That is
// harmless: the Board orders by position and then by id, so the tie is stable.

/** A key that sorts after `last`, the last key in the column, or the first key when it is empty. */
export function keyAfter(last: string | null): string {
  return generateKeyBetween(last, null);
}

/** A key that sorts before `first`, the first key in the column, or the first key when it is empty. */
export function keyBefore(first: string | null): string {
  return generateKeyBetween(null, first);
}

/**
 * A key strictly between `before` and `after`, the keys of the neighbours it goes between.
 * Either may be null at an end of the column. Throws if `before` is not below `after`.
 */
export function keyBetween(before: string | null, after: string | null): string {
  if (before !== null && after !== null && before >= after) {
    throw new Error(`Cannot order between ${before} and ${after}: the first must be lower.`);
  }
  return generateKeyBetween(before, after);
}

/** Longest key accepted from a client. Keys grow about one character per insert into the same gap. */
const MAX_KEY_LENGTH = 200;

/**
 * Whether `key` is an order key this module could have made. A Server Action checks the key a
 * client sends with this, because `generateKeyBetween` throws on a malformed neighbour, so one
 * bad key stored in a column would break every later move in it.
 */
export function isOrderKey(key: string): boolean {
  if (key.length === 0 || key.length > MAX_KEY_LENGTH) return false;
  try {
    generateKeyBetween(key, null);
    return true;
  } catch {
    return false;
  }
}
