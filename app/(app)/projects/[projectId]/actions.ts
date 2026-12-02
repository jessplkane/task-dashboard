'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormResult } from '../../../../lib/action-result';
import { getProject } from '../../../../lib/data/projects';
import { inviteMember, removeMember } from '../../../../lib/data/members';
import {
  createTask,
  deleteTask,
  moveTask,
  updateTask,
  type TaskResult,
} from '../../../../lib/data/tasks';
import { getUser } from '../../../../lib/data/session';
import { parseInviteEmail } from '../../../../lib/invite';
import { isUuid } from '../../../../lib/is-uuid';
import { isOrderKey } from '../../../../lib/ordering';
import { parseTaskInput, type TaskField } from '../../../../lib/task-input';
import { STATUS_VALUES } from '../../../../lib/task-options';
import type { Status } from '../../../../lib/data/types';

/** Server Actions are public endpoints: check the session here, not only in the page. */
async function requireSignedIn() {
  if (!(await getUser())) redirect('/sign-in');
}

const GONE = 'This project no longer exists, or you are not a Member of it.';

/** Bind the Project's id first: `inviteMemberAction.bind(null, project.id)`. */
export async function inviteMemberAction(
  projectId: string,
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<'email'>> {
  await requireSignedIn();
  const typed = formData.get('email');
  const values = { email: typeof typed === 'string' ? typed : '' };
  const parsed = parseInviteEmail(values.email);
  if (!parsed.ok) return { ok: false, fieldErrors: { email: parsed.error }, values };
  if (!isUuid(projectId)) return { ok: false, error: GONE, values };

  let result;
  try {
    result = await inviteMember(projectId, parsed.email);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not invite that user. Try again.', values };
  }
  if (!result.ok) {
    switch (result.reason) {
      case 'no-such-user':
        return { ok: false, fieldErrors: { email: 'No user has that email address.' }, values };
      case 'already-member':
        return {
          ok: false,
          fieldErrors: { email: 'That user is already a member of this project.' },
          values,
        };
      case 'not-a-member':
        return { ok: false, error: GONE, values };
    }
  }

  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

/**
 * Call with the Project's id and the User's. Only the Owner's delete removes a row (RLS), and
 * never the Owner's own, so for anyone else this reports failure and removes nothing.
 */
export async function removeMemberAction(
  projectId: string,
  userId: string,
): Promise<FormResult<never>> {
  await requireSignedIn();
  if (!isUuid(projectId) || !isUuid(userId)) return { ok: false, error: GONE };

  let removed = false;
  try {
    const project = await getProject(projectId);
    if (!project) return { ok: false, error: GONE };
    if (!project.isOwner) return { ok: false, error: 'Only the Owner can remove members.' };
    if (userId === project.owner_id) {
      return { ok: false, error: 'The Owner cannot be removed from the project.' };
    }
    removed = await removeMember(projectId, userId);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not remove the member. Try again.' };
  }
  if (!removed) return { ok: false, error: 'That user is no longer a member of this project.' };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath('/');
  return { ok: true };
}

const TASK_GONE = 'This task no longer exists, or you are not a Member of this project.';

/** Reads the form's text fields, so a failure can hand them back (see `FormResult`). */
function taskValues(formData: FormData): Record<TaskField, string> {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value : '';
  };
  return {
    title: text('title'),
    description: text('description'),
    status: text('status'),
    priority: text('priority'),
    deadline: text('deadline'),
    assigneeId: text('assigneeId'),
  };
}

/** The form result for a failed Task write, in the words the Task form shows. */
function taskFailure(
  result: Extract<TaskResult, { ok: false }>,
  values: Record<TaskField, string>,
): FormResult<TaskField> {
  switch (result.reason) {
    case 'assignee-not-member':
      return {
        ok: false,
        fieldErrors: { assigneeId: 'Choose a member of this project.' },
        values,
      };
    case 'not-a-member':
    case 'not-found':
      return { ok: false, error: TASK_GONE, values };
  }
}

/**
 * Bind the Project's id first. A new Task always goes to the bottom of To do, so the form has
 * no Status field and the one parsed here is fixed.
 */
export async function createTaskAction(
  projectId: string,
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<TaskField>> {
  await requireSignedIn();
  const values = { ...taskValues(formData), status: 'todo' };
  const parsed = parseTaskInput(values);
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };
  if (!isUuid(projectId)) return { ok: false, error: GONE, values };

  let result;
  try {
    result = await createTask(projectId, parsed.value);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not create the task. Try again.', values };
  }
  if (!result.ok) return taskFailure(result, values);

  revalidatePath(`/projects/${projectId}`);
  revalidatePath('/');
  return { ok: true };
}

/** Bind the Project's id and then the Task's: `updateTaskAction.bind(null, projectId, task.id)`. */
export async function updateTaskAction(
  projectId: string,
  taskId: string,
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<TaskField>> {
  await requireSignedIn();
  const values = taskValues(formData);
  const parsed = parseTaskInput(values);
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };
  if (!isUuid(projectId) || !isUuid(taskId)) return { ok: false, error: TASK_GONE, values };

  let result;
  try {
    result = await updateTask(projectId, taskId, parsed.value);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not save the task. Try again.', values };
  }
  if (!result.ok) return taskFailure(result, values);

  revalidatePath(`/projects/${projectId}`);
  revalidatePath('/');
  return { ok: true };
}

/** Call with the Project's id and the Task's. Any Member may delete; RLS refuses anyone else. */
export async function deleteTaskAction(
  projectId: string,
  taskId: string,
): Promise<FormResult<never>> {
  await requireSignedIn();
  if (!isUuid(projectId) || !isUuid(taskId)) return { ok: false, error: TASK_GONE };

  let deleted = false;
  try {
    deleted = await deleteTask(projectId, taskId);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not delete the task. Try again.' };
  }
  if (!deleted) return { ok: false, error: TASK_GONE };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath('/');
  return { ok: true };
}

/**
 * Persists a move from the Board: the Status and the position key the browser worked out (see
 * `planMove`). Any Member may move any Task. The key is checked, because a malformed one stored in
 * a column would make every later move in it fail. The caller applied the move optimistically, so
 * a failure here is what rolls it back.
 */
export async function moveTaskAction(
  projectId: string,
  taskId: string,
  status: string,
  position: string,
): Promise<FormResult<never>> {
  await requireSignedIn();
  if (!isUuid(projectId) || !isUuid(taskId)) return { ok: false, error: TASK_GONE };
  if (!(STATUS_VALUES as string[]).includes(status) || !isOrderKey(position)) {
    return { ok: false, error: 'That is not a place on the board.' };
  }

  let moved = false;
  try {
    moved = await moveTask(projectId, taskId, status as Status, position);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not move the task. Try again.' };
  }
  if (!moved) return { ok: false, error: TASK_GONE };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath('/'); // The open and Overdue counts depend on which Tasks are Done.
  return { ok: true };
}
