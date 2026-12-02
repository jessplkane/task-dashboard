'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import type { FormState } from '../../../../../lib/action-result';
import type { Task } from '../../../../../lib/data/types';
import { PRIORITIES, STATUSES } from '../../../../../lib/task-options';
import type { TaskField } from '../../../../../lib/task-input';
import { Button } from '../../../../../components/ui/button';
import { DialogActions } from '../../../../../components/ui/dialog';
import { Select } from '../../../../../components/ui/select';
import { SubmitButton } from '../../../../../components/ui/submit-button';
import { TextInput } from '../../../../../components/ui/text-input';
import { Textarea } from '../../../../../components/ui/textarea';
import { Toast } from '../../../../../components/ui/toast';
import { FormDialog } from '../../../_components/form-dialog';
import * as formStyles from '../../../_components/project-form.css';
import { createTaskAction, deleteTaskAction, updateTaskAction } from '../actions';
import * as styles from './task-form.css';

export type AssigneeOption = { userId: string; name: string };

type EditableTask = Pick<
  Task,
  'id' | 'title' | 'description' | 'status' | 'priority' | 'deadline' | 'assignee_id'
>;

type Props = { projectId: string; members: AssigneeOption[] } & (
  { mode: 'create' } | { mode: 'edit'; task: EditableTask }
);

/**
 * "New task" or "Edit task". Any Member can use either. A new Task goes to the bottom of To do,
 * so only editing has a Status field. The Assignee choices are the Project's Members, and the
 * database refuses anyone else.
 */
export function TaskFormDialog(props: Props) {
  const creating = props.mode === 'create';

  return (
    <FormDialog
      trigger={
        creating
          ? { label: 'New task' }
          : {
              label: 'Edit',
              ariaLabel: `Edit ${props.task.title}`,
              variant: 'secondary',
              size: 'sm',
            }
      }
      title={creating ? 'New task' : 'Edit task'}
    >
      {(close) => <TaskForm {...props} onDone={close} />}
    </FormDialog>
  );
}

function TaskForm(props: Props & { onDone: () => void }) {
  const { projectId, members, onDone } = props;
  const task = props.mode === 'edit' ? props.task : null;
  const submit =
    props.mode === 'edit'
      ? updateTaskAction.bind(null, projectId, props.task.id)
      : createTaskAction.bind(null, projectId);

  const [state, formAction] = useActionState<FormState<TaskField>, FormData>(
    async (previous, formData) => {
      const result = await submit(previous, formData);
      if (result.ok) onDone();
      return result;
    },
    null,
  );
  const failed = state && !state.ok ? state : null;
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // The form stays mounted while the confirmation shows, so "Back" keeps what was typed. Focus
  // follows the swap: the control that had it has just been hidden.
  const deleteButton = useRef<HTMLButtonElement>(null);
  const confirmCancel = useRef<HTMLButtonElement>(null);
  const swapped = useRef(false);
  useEffect(() => {
    if (!swapped.current) return;
    (confirmingDelete ? confirmCancel : deleteButton).current?.focus();
  }, [confirmingDelete]);

  return (
    <>
      <form action={formAction} className={formStyles.form} hidden={confirmingDelete}>
        {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
        <TextInput
          label="Title"
          name="title"
          autoComplete="off"
          defaultValue={failed?.values?.title ?? task?.title ?? ''}
          error={failed?.fieldErrors?.title}
        />
        <Textarea
          label="Description"
          name="description"
          hint="Optional."
          defaultValue={failed?.values?.description ?? task?.description ?? ''}
          error={failed?.fieldErrors?.description}
        />
        {task ? (
          <Select
            label="Status"
            name="status"
            defaultValue={failed?.values?.status ?? task.status}
            error={failed?.fieldErrors?.status}
          >
            {STATUSES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        ) : null}
        <div className={styles.pair}>
          <Select
            label="Priority"
            name="priority"
            defaultValue={failed?.values?.priority ?? task?.priority ?? 'none'}
            error={failed?.fieldErrors?.priority}
          >
            {PRIORITIES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <TextInput
            label="Deadline"
            name="deadline"
            type="date"
            hint="Optional."
            defaultValue={failed?.values?.deadline ?? task?.deadline ?? ''}
            error={failed?.fieldErrors?.deadline}
          />
        </div>
        <Select
          label="Assignee"
          name="assigneeId"
          defaultValue={failed?.values?.assigneeId ?? task?.assignee_id ?? ''}
          error={failed?.fieldErrors?.assigneeId}
        >
          <option value="">Unassigned</option>
          {members.map(({ userId, name }) => (
            <option key={userId} value={userId}>
              {name}
            </option>
          ))}
        </Select>
        <DialogActions>
          {task ? (
            <Button
              ref={deleteButton}
              variant="danger"
              className={styles.spread}
              onClick={() => {
                swapped.current = true;
                setConfirmingDelete(true);
              }}
            >
              Delete
            </Button>
          ) : null}
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
          <SubmitButton>{task ? 'Save changes' : 'Create task'}</SubmitButton>
        </DialogActions>
      </form>
      {task ? (
        <DeleteConfirm
          projectId={projectId}
          task={task}
          hidden={!confirmingDelete}
          cancelRef={confirmCancel}
          onBack={() => setConfirmingDelete(false)}
          onDone={onDone}
        />
      ) : null}
    </>
  );
}

function DeleteConfirm({
  projectId,
  task,
  hidden,
  cancelRef,
  onBack,
  onDone,
}: {
  projectId: string;
  task: EditableTask;
  hidden: boolean;
  cancelRef: React.Ref<HTMLButtonElement>;
  onBack: () => void;
  onDone: () => void;
}) {
  const [state, formAction] = useActionState<FormState<never>, FormData>(async () => {
    const result = await deleteTaskAction(projectId, task.id);
    if (result.ok) onDone();
    return result;
  }, null);
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className={styles.confirm} hidden={hidden}>
      {failed?.error ? <Toast tone="error">{failed.error}</Toast> : null}
      <p className={styles.confirmText}>
        Delete <strong>{task.title}</strong>? This cannot be undone.
      </p>
      <DialogActions>
        <Button ref={cancelRef} variant="secondary" onClick={onBack}>
          Keep task
        </Button>
        <SubmitButton variant="danger">Delete task</SubmitButton>
      </DialogActions>
    </form>
  );
}
