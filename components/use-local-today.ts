'use client';

import { useSyncExternalStore } from 'react';
import { localDateString } from '../lib/overdue';

const subscribe = () => () => {};

/**
 * Today's date in the viewer's local calendar (`YYYY-MM-DD`), or `null` on the server and
 * during hydration. Render nothing date-dependent while it is `null`: the server cannot know
 * the viewer's date, and guessing one risks a hydration mismatch or a wrong Overdue badge.
 * The date is read once per render and does not roll over at midnight until the next render.
 */
export function useLocalToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localDateString(new Date()),
    () => null,
  );
}
