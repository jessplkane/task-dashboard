'use client';

import { useActionState } from 'react';
import type { FormState } from '../../../../../lib/action-result';
import { Button } from '../../../../../components/ui/button';
import { DialogActions } from '../../../../../components/ui/dialog';
import { SubmitButton } from '../../../../../components/ui/submit-button';
import { Toast } from '../../../../../components/ui/toast';
import { FormDialog } from '../../../_components/form-dialog';
import * as formStyles from '../../../_components/project-form.css';
import { removeMemberAction } from '../actions';

type Props = { projectId: string; member: { userId: string; name: string } };

/**
 * Owner-only, and never offered for the Owner. The server checks the role again and the
 * database refuses anyone but the Owner regardless.
 */
export function RemoveMemberDialog({ projectId, member }: Props) {
  return (
    <FormDialog
      trigger={{
        label: 'Remove',
        ariaLabel: `Remove ${member.name}`,
        variant: 'secondary',
        size: 'sm',
      }}
      title={`Remove ${member.name}?`}
      description="They lose access to this project at once, and any tasks assigned to them become unassigned."
    >
      {(close) => <RemoveForm projectId={projectId} member={member} onDone={close} />}
    </FormDialog>
  );
}

function RemoveForm({ projectId, member, onDone }: Props & { onDone: () => void }) {
  const [state, formAction] = useActionState<FormState<never>, FormData>(async () => {
    const result = await removeMemberAction(projectId, member.userId);
    if (result.ok) onDone();
    return result;
  }, null);
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className={formStyles.form}>
      {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <SubmitButton variant="danger">Remove member</SubmitButton>
      </DialogActions>
    </form>
  );
}
