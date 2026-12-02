'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '../../components/ui/button';
import * as styles from './_components/status-message.css';

/** Catches anything thrown while rendering an app route, inside the shell so the header stays. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className={styles.message}>
      <h1>Something went wrong</h1>
      <p className={styles.muted}>The page could not be loaded. Trying again often fixes it.</p>
      <Button onClick={() => retry()}>Try again</Button>
      <Link href="/">Back to projects</Link>
    </div>
  );
}
