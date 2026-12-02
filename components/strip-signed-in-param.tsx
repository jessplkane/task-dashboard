'use client';

import { useEffect } from 'react';
import { withoutSignedInParam } from '../lib/guard-redirect-query';

/**
 * Removes the `?signed-in=1` that the OAuth callback adds to its redirect (see
 * `guardRedirectQuery`), so the address bar shows a clean URL. `replaceState` replaces the
 * history entry rather than adding one, and Next's router picks the change up.
 */
export function StripSignedInParam() {
  useEffect(() => {
    const clean = withoutSignedInParam(window.location.href);
    if (clean) window.history.replaceState(null, '', clean);
  }, []);
  return null;
}
