'use client';

import type { ComponentProps } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from './button';

/**
 * A submit Button for use inside a `<form action>`. It shows the busy state while the
 * action runs, and ignores a second click.
 */
export function SubmitButton(props: Omit<ComponentProps<typeof Button>, 'type' | 'loading'>) {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" loading={pending} />;
}
