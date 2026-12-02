# 06: Members and Invite

## Goal

Members can see who is in a Project and Invite existing Users. The Owner can remove Members.

## Depends on

5.

## Scope

- A Members panel on the Project, listing each Member with their role.
- An Invite form taking an exact email. Trim and lowercase before sending. Calls the Invite function from task 02. Inline errors for no such user and already a Member.
- Remove Member (Owner only; not the Owner themselves). The removed User loses access immediately and their assigned Tasks become unassigned.
- Server Actions with typed results and error mapping from the database errors.

## Out of scope

Autocomplete (deliberately not built: it would expose other Users' details), accept or decline, Members leaving (see `docs/follow-ups.md`), and the Demo Session's persona-only lookup (task 09).

## Acceptance

- Inviting an existing User makes them a Member immediately, and the Project appears in their list on refresh.
- An unknown email and a duplicate each show a distinct inline error.
- A Member sees no Remove control, and a hand-crafted remove request from a Member is rejected.
- Removing a Member unassigns their Tasks, and the removed User can no longer open the Project.
- Vitest, typecheck and lint pass.

## Handoff

Done. Typecheck, lint, Prettier and Vitest (55 tests) pass. Every Acceptance item was run against the local stack with a throwaway Playwright script (22 of 23 checks passed; the one miss was a wrong expectation in the script about the email input's whitespace, see Decisions). The script is not committed, and task 10's suite should cover these flows.

### Verified

- **Invite**: a Member (the Owner and a plain Member both have the form) invites by email, with surrounding spaces and upper case, and the new Member is listed at once. The invitee sees the Project on their home page. A blank email, an unknown email and a duplicate each show their own inline message on the field.
- **Remove**: the Owner removes a Member through a confirm dialog. The Member's assigned Task stays and is unassigned, and the removed User gets "Project not found" on the Project page and no rows over REST. Cancel removes nothing.
- **Hand-crafted remove as a Member**: a Server Action POST replaying the Owner's captured remove request with the Member's cookies returns "Only the Owner can remove members." and removes nothing. REST deletes of a Member's row by a Member, and of the Owner's own row by the Owner, match no rows.
- **Axe** on the Project page and the remove dialog, light and dark, at 390px: no violations (run after the dialog's open animation finishes; mid-animation axe reports contrast).

### What exists

- `lib/invite.ts`: `parseInviteEmail` (trim, lowercase, blank is an error) and `inviteFailureFromCode`, which names the SQLSTATEs `invite_member` raises (`TD001` no such user, `TD002` already a Member, `42501` not a Member). Tested in `lib/invite.test.ts`.
- `lib/data/members.ts`: `listMembers` (Owner first, then join order, with display name and email), `inviteMember` (returns `{ ok: false, reason }` for the three named failures, throws on anything else) and `removeMember` (false when RLS matched no row).
- `app/(app)/projects/[projectId]/actions.ts`: `inviteMemberAction` (bind the Project id) and `removeMemberAction(projectId, userId)`. The remove action checks the role itself, so a Member gets a specific message and not the generic "no longer a member".
- `projects/[projectId]/_components/`: `members-panel.tsx` (Server Component: list, role badges, "(you)", Invite form), `invite-form.tsx`, `remove-member-dialog.tsx`, `members-panel.css.ts`. The Project page renders the panel under the Board (added by task 07; it sat under the header until then).
- `FormDialog`'s `trigger` takes optional `size` and `ariaLabel`, so a row's button reads "Remove" and is announced "Remove Bob".

### Decisions and deviations

- Removal asks for confirmation in a dialog, which the task did not require; it is irreversible in effect (the User must be invited again, and Task assignments are not restored).
- The email input is `type="email"`, so the browser blocks a malformed address before it reaches the server, and strips surrounding spaces from the echoed value. The server still trims and lowercases.
- A successful Invite shows "Added to the project." in a `role="status"` region; it stays until the next submit.
- The panel shows each Member's email under their name. That is allowed: a User can read the Profiles of Users who share a Project with them. A Demo Session visitor has no email, so only the name shows.

### Gotchas

- The remove form's `useActionState` reducer takes no arguments and calls `removeMemberAction(projectId, userId)` directly, so the action declares no `previous` parameter.
- To drive the app as a signed-in User in a script, sign in with `signInWithPassword` through `createServerClient` with an in-memory cookie jar, then add those cookies to the Playwright context; this gives correctly chunked `sb-*` cookies. Create users with the service-role admin API (`email_confirm: true`).
