'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Refreshing twice within this window (a tab switch fires both events) is one refresh. */
const MIN_GAP_MS = 2000;

/**
 * There is no realtime, so a Member sees other Members' changes when they come back to the tab:
 * this re-renders the page's Server Components when the window gains focus or becomes visible.
 * The refresh keeps client state, so an open dialog and what is typed in it survive.
 */
export function RefreshOnFocus() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    function refresh() {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - last < MIN_GAP_MS) return;
      last = Date.now();
      router.refresh();
    }
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);

  return null;
}
