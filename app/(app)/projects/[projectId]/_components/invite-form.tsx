'use client';

import { useActionState } from 'react';
import type { FormState } from '../../../../../lib/action-result';
import { SubmitButton } from '../../../../../components/ui/submit-button';
import { TextInput } from '../../../../../components/ui/text-input';
import { Toast } from '../../../../../components/ui/toast';
import { inviteMemberAction } from '../actions';
import * as styles from './members-panel.css';

/**
 * Any Member may invite. The User is found by their exact email: there is no search, so the
 * form cannot be used to browse other Users. "No such user" and "already a Member" are
 * separate messages on the field. In a Demo Session `demoHint` is the address of a sample
 * teammate who can be invited, since no other address will be found.
 */
export function InviteForm({
  projectId,
  demoHint,
}: {
  projectId: string;
  demoHint: string | null;
}) {
  const [state, formAction] = useActionState<FormState<'email'>, FormData>(
    inviteMemberAction.bind(null, projectId),
    null,
  );
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className={styles.inviteForm}>
      {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
      <TextInput
        className={styles.inviteField}
        label="Invite by email"
        name="email"
        type="email"
        autoComplete="off"
        hint={
          demoHint
            ? `In the demo, only the sample teammates can be invited. Try ${demoHint}.`
            : 'They must already have an account.'
        }
        defaultValue={failed?.values?.email ?? ''}
        error={failed?.fieldErrors?.email}
      />
      <SubmitButton variant="secondary">Invite</SubmitButton>
      <p role="status" className={styles.status}>
        {state?.ok ? 'Added to the project.' : null}
      </p>
    </form>
  );
}
