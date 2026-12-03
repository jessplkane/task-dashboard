import 'server-only';
import { inviteFailureFromCode, type InviteFailure } from '../invite';
import { createClient } from '../supabase/server';
import type { Member, Profile } from './types';

/** A Member of a Project with the Profile details the Members panel shows. */
export type ProjectMember = Pick<Member, 'user_id' | 'role'> &
  Pick<Profile, 'display_name'> & {
    /** Null for a visitor in a Demo Session, who signs in anonymously. */
    email: string | null;
  };

/** The Project's Members, the Owner first and then in the order they joined. RLS hides other Projects'. */
export async function listMembers(projectId: string): Promise<ProjectMember[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('members')
    .select('user_id, role, profiles(display_name, email)')
    .eq('project_id', projectId)
    // `role` is an enum declared owner first, so ascending puts the Owner on top.
    .order('role')
    .order('created_at');
  if (error) throw new Error(`Could not list the Members: ${error.message}`);

  return data.map(({ user_id, role, profiles }) => ({
    user_id,
    role,
    display_name: profiles?.display_name ?? 'Unknown user',
    email: profiles?.email ?? null,
  }));
}

export type InviteResult = { ok: true } | { ok: false; reason: InviteFailure };

/**
 * Invites an existing User by email through `invite_member`. The email is already normalised.
 * The three failures the function names come back as a `reason`; any other error throws.
 */
export async function inviteMember(projectId: string, email: string): Promise<InviteResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('invite_member', {
    p_project_id: projectId,
    p_email: email,
  });
  if (!error) return { ok: true };

  const reason = inviteFailureFromCode(error.code);
  if (reason) return { ok: false, reason };
  throw new Error(`Could not invite the User: ${error.message}`);
}

/**
 * Removes a Member. The database unassigns their Tasks and ends their access. False when RLS
 * matched no row: the caller is not the Owner, the User is not a Member, or the User is the Owner.
 */
export async function removeMember(projectId: string, userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('members')
    .delete()
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw new Error(`Could not remove the Member: ${error.message}`);
  return data.length > 0;
}

/**
 * The email of a sample teammate the Invite form can suggest to a visitor in a Demo Session,
 * or null when there is none: the viewer is not in a Demo Session, or every teammate is
 * already a Member.
 */
export async function getDemoInviteHint(projectId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('demo_invite_hint', { p_project_id: projectId });
  if (error) throw new Error(`Could not read the Invite hint: ${error.message}`);
  return data;
}
