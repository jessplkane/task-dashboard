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
