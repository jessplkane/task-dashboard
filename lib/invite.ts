// Pure pieces of Invite: normalising the email, and naming the database's errors.
// `invite_member` (migration 20261124121122) raises these SQLSTATEs.

export type ParsedInviteEmail = { ok: true; email: string } | { ok: false; error: string };

/**
 * Trims and lowercases an email from a form, as `invite_member` does. The database matches the
 * exact address, so nothing else is checked here: an address that is not one finds no User.
 */
export function parseInviteEmail(value: unknown): ParsedInviteEmail {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email === '') return { ok: false, error: 'Enter an email address.' };
  return { ok: true, email };
}

export type InviteFailure = 'no-such-user' | 'already-member' | 'not-a-member';

/** The failure a `invite_member` error code stands for, or null for any other error. */
export function inviteFailureFromCode(code: string | undefined): InviteFailure | null {
  switch (code) {
    case 'TD001':
      return 'no-such-user';
    case 'TD002':
      return 'already-member';
    case '42501':
      return 'not-a-member';
    default:
      return null;
  }
}
