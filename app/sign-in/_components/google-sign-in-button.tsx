'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '../../../components/ui/button';

/**
 * Submit button for the Google sign-in form. Starting sign-in takes a moment (a server
 * round trip, then Google), so it shows progress and ignores a second click. It stays in
 * the pending state until the browser leaves for Google, or until the action returns with
 * an error and the page re-renders.
 */
export function GoogleSignInButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" loading={pending}>
      {pending ? 'Redirecting to Google…' : 'Sign in with Google'}
    </Button>
  );
}
