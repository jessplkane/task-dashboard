'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '../../../components/ui/button';
import type { DemoRole } from '../../../lib/demo';
import * as styles from '../sign-in.css';

const CHOICES: { role: DemoRole; label: string }[] = [
  { role: 'owner', label: 'Try the demo as Owner' },
  { role: 'member', label: 'Try the demo as Member' },
];

/**
 * The two ways into a Demo Session. Each is a submit button whose `role` value reaches the
 * action. Starting takes a few round trips (sign in, then seed), so the chosen button shows
 * progress and both ignore a second click until the page changes.
 */
export function DemoButtons() {
  const { pending, data } = useFormStatus();
  const chosen = data?.get('role');

  return (
    <div className={styles.demoChoices}>
      {CHOICES.map(({ role, label }) => (
        <Button
          key={role}
          type="submit"
          name="role"
          value={role}
          variant="secondary"
          loading={pending && chosen === role}
          disabled={pending}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
