'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormResult } from '../../../../lib/action-result';
import { getProject } from '../../../../lib/data/projects';
import { inviteMember, removeMember } from '../../../../lib/data/members';
import { getUser } from '../../../../lib/data/session';
import { parseInviteEmail } from '../../../../lib/invite';
import { isUuid } from '../../../../lib/is-uuid';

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
