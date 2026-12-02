'use client';

import { useActionState } from 'react';
import type { FormState } from '../../../lib/action-result';
import { Button } from '../../../components/ui/button';
import { DialogActions } from '../../../components/ui/dialog';
import { SubmitButton } from '../../../components/ui/submit-button';
import { TextInput } from '../../../components/ui/text-input';
import { Textarea } from '../../../components/ui/textarea';
import { Toast } from '../../../components/ui/toast';
import { createProjectAction, updateProjectAction } from '../projects/actions';
import { FormDialog } from './form-dialog';
import * as styles from './project-form.css';

type Props =
  | { mode: 'create' }
  | { mode: 'edit'; project: { id: string; name: string; description: string | null } };

/** "New project" or "Edit project": the same fields, validated the same way on the server. */
export function ProjectFormDialog(props: Props) {
  const creating = props.mode === 'create';

  return (
    <FormDialog
      trigger={creating ? { label: 'New project' } : { label: 'Edit', variant: 'secondary' }}
      title={creating ? 'New project' : 'Edit project'}
    >
      {(close) => <ProjectForm {...props} onDone={close} />}
    </FormDialog>
  );
}

function ProjectForm(props: Props & { onDone: () => void }) {
  const { onDone } = props;
  const initial = props.mode === 'edit' ? props.project : { name: '', description: '' };
  const submit =
    props.mode === 'edit' ? updateProjectAction.bind(null, props.project.id) : createProjectAction;

  const [state, formAction] = useActionState<FormState<'name' | 'description'>, FormData>(
    async (previous, formData) => {
      const result = await submit(previous, formData);
      if (result.ok) onDone();
      return result;
    },
    null,
  );
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className={styles.form}>
      {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
      <TextInput
        label="Name"
        name="name"
        autoComplete="off"
        defaultValue={failed?.values?.name ?? initial.name}
        error={failed?.fieldErrors?.name}
      />
      <Textarea
        label="Description"
        name="description"
        hint="Optional."
        defaultValue={failed?.values?.description ?? initial.description ?? ''}
        error={failed?.fieldErrors?.description}
      />
      <DialogActions>
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <SubmitButton>{props.mode === 'create' ? 'Create project' : 'Save changes'}</SubmitButton>
      </DialogActions>
    </form>
  );
}
