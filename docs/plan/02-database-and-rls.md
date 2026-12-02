# 02: Database schema, RLS and policy tests

## Goal

The whole data model and every access rule live in Postgres migrations, with tests proving the rules. This is the authorization boundary in [ADR 0002](../adr/0002-supabase-rls-as-authorization-boundary.md).

## Depends on

01 (Supabase CLI initialised).

## User-only prerequisites

Docker running locally, because the Supabase CLI's local stack needs it.

## Scope

Migrations under `supabase/migrations/`, covering:

- **Profiles**: one per auth User, created by a trigger on sign-up. Display name falls back to the email's local part. Email stored trimmed and lowercased.
- **Projects**, **Members** (with Owner and Member roles) and **Tasks**, as defined in `CONTEXT.md`. Status is a database enum of the three fixed values ([ADR 0001](../adr/0001-fixed-board-columns.md)). Priority is an enum of None, Low, Medium, High. Deadline is a `date`.
- **Project creation** makes the creator the Owner and a Member in the same transaction. There is exactly one Owner per Project, and the Owner cannot be changed.
- **An Assignee must be a Member of the Task's Project.** Enforce it in the database.
- **Task order** is a text key per Task, ordered with `COLLATE "C"`. Fractional-indexing keys sort incorrectly under locale collations.
- **Removing a Member** unassigns their Tasks in that Project. Tasks they created stay.
- **Invite** is a function that finds an existing User by exact, trimmed, lowercased email and adds them as a Member. It errors distinctly for no such user and already a Member. Direct reads of other Users' profiles are not allowed: a User can read only profiles of people who share a Project with them.
- **RLS** on every table. Non-Members see and change nothing. Members can read the Project, edit its name and description, and create, edit and delete any Task. Members can invite. Only the Owner can delete the Project or remove Members.
- Generate TypeScript types from the schema and commit them.

## Out of scope

Anonymous or demo behaviour (task 09), Supabase Auth configuration (task 03), any application code.

## Acceptance

- `supabase db reset` applies every migration cleanly.
- `supabase test db` passes pgTAP tests proving each of these: a non-Member can read and change nothing in any table; a Member cannot delete a Project or remove a Member; a Member can invite and create, edit and delete Tasks; the Owner can delete and remove; assigning a non-Member is rejected; removing a Member unassigns their Tasks and keeps the Tasks they created; profiles of strangers are unreadable; Invite matches only an exact email; the Owner row cannot be changed.
- Generated types are committed and the project type-checks.

## Handoff

Status: **done**. `supabase db reset` applies all three migrations, `supabase test db` passes 66 of 66, and `lib/supabase/database.types.ts` is generated and type-checks. As a mutation check, I weakened the Project delete policy and dropped the Assignee constraint in the live database; the tests failed, and passed again after a reset.

Local stack: `npx supabase start` (needs Docker Desktop running). The Supabase CLI fails with "docker: command not found" unless Docker's binary is on PATH, and Docker Desktop does not put it there by default: run `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` first. Regenerate types after any migration with `npm run db:types`.

### What exists

- `supabase/migrations/…_profiles.sql`: `profiles`, an idempotent `create_profile(p_id, p_email, p_meta)` function, the `on_auth_user_created` trigger that calls it, and a backfill that creates a profile for every auth user that exists when the migration runs (the trigger only sees new sign-ups). The three migrations are applied to the hosted project (`npx supabase db push --remote`, run by the user); `supabase test db` still runs only against the local stack.
- `supabase/migrations/…_projects_and_members.sql`: `projects`, `members`, policy helpers, all RLS policies for those tables and for profiles, `create_project` and `invite_member`.
- `supabase/migrations/…_tasks.sql`: the status and priority enums, `tasks`, and its policies.
- `supabase/tests/database/policies.test.sql`: one file, one fixture, 66 assertions covering every Acceptance item.
- npm scripts `db:reset`, `db:test`, `db:types`.

### Design notes for later tasks

- **Writes**: clients cannot insert into `projects` or `members`. Use `rpc('create_project', { p_name, p_description })` and `rpc('invite_member', { p_project_id, p_email })`. Removing a Member is a plain delete on `members` (Owner only).
- **Invite errors**, by SQLSTATE: `42501` caller is not a Member, `TD001` no such user, `TD002` already a Member. PostgREST returns the SQLSTATE as `error.code`.
- **Owner**: `projects.owner_id` is fixed (no update privilege), and the Owner also has a `members` row with `role = 'owner'`. A partial unique index allows one such row per Project, and nothing can delete it except deleting the Project or the Owner's account. Deleting the Owner's account deletes the Project.
- **Column privileges**: Members can update only `projects.name` and `description`. Task `project_id` and `created_by` are fixed after insert, so a Task cannot move Projects. The Status, Priority, Deadline, Assignee and `position` are updatable.
- **Assignee**: a composite foreign key `(project_id, assignee_id)` to `members` enforces Membership, and `on delete set null (assignee_id)` unassigns Tasks when a Member is removed. A violation is `23503`.
- **`tasks.position`** is `text collate "C"`. Keys are not unique; order by `position` then `id` for a stable result.
- **Anonymous sign-ins** get a profile with a null email and display name `Guest`. This keeps sign-in from failing; the Demo Session task owns the rest.
- **`created_by`** defaults to `auth.uid()` and a policy requires it to match, so omit it on insert.
