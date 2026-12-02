'use client';

import { useFormStatus } from 'react-dom';
import * as styles from '../sign-in.css';

/**
 * Submit button for the Google sign-in form. Starting sign-in takes a moment (a server
 * round trip, then Google), so it shows progress and ignores a second click. It stays in
 * the pending state until the browser leaves for Google, or until the action returns with
 * an error and the page re-renders.
 */
export function GoogleSignInButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className={styles.button} disabled={pending} aria-busy={pending}>
      {pending ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {pending ? 'Redirecting to Google…' : 'Sign in with Google'}
    </button>
  );
}
