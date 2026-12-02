'use client';

import { useActionState, useState } from 'react';
import type { FormState } from '../../../../../lib/action-result';
import { Button } from '../../../../../components/ui/button';
import { DialogActions } from '../../../../../components/ui/dialog';
import { SubmitButton } from '../../../../../components/ui/submit-button';
import { TextInput } from '../../../../../components/ui/text-input';
import { Toast } from '../../../../../components/ui/toast';
import { FormDialog } from '../../../_components/form-dialog';
import * as formStyles from '../../../_components/project-form.css';
import { deleteProjectAction } from '../../actions';

/**
 * Owner-only. Deleting is permanent, so the Owner types the Project's name to confirm. The
 * server checks the name again, and the database refuses anyone but the Owner regardless.
 */
export function DeleteProjectDialog({ project }: { project: { id: string; name: string } }) {
  return (
    <FormDialog
      trigger={{ label: 'Delete project', variant: 'danger' }}
      title="Delete project"
      description="This permanently deletes the project and every task on its board."
    >
      {(close) => <DeleteForm project={project} onCancel={close} />}
    </FormDialog>
  );
}

function DeleteForm({
  project,
  onCancel,
}: {
  project: { id: string; name: string };
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState('');
  const [state, formAction] = useActionState<FormState<'confirmName'>, FormData>(
    deleteProjectAction.bind(null, project.id),
    null,
  );
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className={formStyles.form}>
      {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
      <TextInput
        label={`Type “${project.name}” to confirm`}
        name="confirmName"
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        error={failed?.fieldErrors?.confirmName}
      />
      <DialogActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton variant="danger" disabled={typed !== project.name}>
          Delete project
        </SubmitButton>
      </DialogActions>
    </form>
  );
}
