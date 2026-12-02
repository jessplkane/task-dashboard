'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormResult } from '../../../lib/action-result';
import {
  createProject,
  deleteProject,
  getProject,
  updateProject,
} from '../../../lib/data/projects';
import { getUser } from '../../../lib/data/session';
import { isUuid } from '../../../lib/is-uuid';
import { parseProjectInput } from '../../../lib/project-input';

type ProjectField = 'name' | 'description';

/** Reads the form's text fields, so a failure can hand them back (see `FormResult`). */
function projectValues(formData: FormData): Record<ProjectField, string> {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value : '';
  };
  return { name: text('name'), description: text('description') };
}

/** Server Actions are public endpoints: check the session here, not only in the page. */
async function requireSignedIn() {
  if (!(await getUser())) redirect('/sign-in');
}

export async function createProjectAction(
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<ProjectField>> {
  await requireSignedIn();
  const values = projectValues(formData);
  const parsed = parseProjectInput(values.name, values.description);
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };

  let projectId: string;
  try {
    projectId = (await createProject(parsed.value)).id;
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not create the project. Try again.', values };
  }
  revalidatePath('/');
  redirect(`/projects/${projectId}`);
}

/** Bind the Project's id first: `updateProjectAction.bind(null, project.id)`. */
export async function updateProjectAction(
  projectId: string,
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<ProjectField>> {
  await requireSignedIn();
  const values = projectValues(formData);
  const parsed = parseProjectInput(values.name, values.description);
  if (!parsed.ok) return { ok: false, fieldErrors: parsed.errors, values };
  if (!isUuid(projectId)) return { ok: false, error: 'This project no longer exists.', values };

  let updated;
  try {
    updated = await updateProject(projectId, parsed.value);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not save the changes. Try again.', values };
  }
  if (!updated) {
    return {
      ok: false,
      error: 'This project no longer exists, or you are not a Member of it.',
      values,
    };
  }
  revalidatePath('/');
  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

/**
 * Bind the Project's id first. The caller must type the Project's exact name, checked here as
 * well as in the dialog. Only the Owner's delete removes a row (RLS), so for anyone else this
 * reports failure and deletes nothing.
 */
export async function deleteProjectAction(
  projectId: string,
  _previous: unknown,
  formData: FormData,
): Promise<FormResult<'confirmName'>> {
  await requireSignedIn();
  const typed = formData.get('confirmName');
  const values = { confirmName: typeof typed === 'string' ? typed : '' };
  if (!isUuid(projectId)) return { ok: false, error: 'This project no longer exists.', values };

  let deleted = false;
  try {
    const project = await getProject(projectId);
    if (!project) return { ok: false, error: 'This project no longer exists.', values };
    if (values.confirmName !== project.name) {
      return { ok: false, fieldErrors: { confirmName: 'Type the project name exactly.' }, values };
    }
    deleted = await deleteProject(projectId);
  } catch (error) {
    console.error(error);
    return { ok: false, error: 'Could not delete the project. Try again.', values };
  }
  if (!deleted) return { ok: false, error: 'Only the Owner can delete a project.', values };

  revalidatePath('/');
  redirect('/');
}
