# 09: Demo Session

## Goal

"Try the demo" gives any visitor a private, freshly seeded sandbox where they choose to be Owner or Member.

## Depends on

03, 06, 07.

## User-only prerequisites

- Enable anonymous sign-ins in the Supabase dashboard.
- Enable the `pg_cron` extension on the hosted project, if the scheduled cleanup uses it.

## Scope

- The "Try the demo" flow on the sign-in page, with a choice of Owner or Member, using Supabase anonymous sign-in.
- Four seeded persona Users as fixed auth rows from a migration. Three are Members of every sandbox Project, one is not.
- A database function that seeds a sandbox Project for the caller in the chosen role. If the visitor chose Member, a persona is the Owner. The Project includes Tasks across every Status and Priority, one Overdue Task, and one Task assigned to the visitor.
- In a Demo Session, Invite matches only the personas. Enforce this in the database, not just the UI, so a visitor can never probe real Users' emails. The UI hints at the outside persona's email so the Invite flow is discoverable.
- A scheduled cleanup that deletes anonymous Users and their sandbox Projects after a set age. Pick the age and record it.
- Forward the visitor's IP to Supabase (`Sb-Forwarded-For`, which needs the setting enabled in the dashboard), so every visitor isn't rate-limited under Netlify's server IP.
- Anonymous sign-ins default to 30 per hour per IP. Check whether that is enough, and note it.

## Out of scope

Choosing the shape of the seed data. It is always the same populated Project.

## Acceptance

- "Try the demo" as Member shows the seeded Project, no Delete Project or Remove Member controls, and a hand-crafted delete is rejected by the database.
- "Try the demo" as Owner can Invite the hinted persona, who then appears as a Member.
- Invite of a real User's email from a Demo Session returns the same "no such user" error as an unknown email.
- Two simultaneous sessions never see each other's data.
- A pgTAP test covers persona-only lookup and the cleanup function.

## Notes from earlier tasks

- The sign-in page has a disabled "Try the demo" button from task 03; this task makes it work.
- Anonymous sign-ins already get a profile with a null email and the display name `Guest` (task 02), and the Members panel shows only a name for a Member with no email (task 06).
- `invite_member` is the function to change for persona-only lookup (task 02 and 06 handoffs: SQLSTATEs `TD001` no such user, `TD002` already a Member, `42501` not a Member). The Invite form already maps `TD001` to "No user has that email address."
- Seed Tasks with position keys from `keyAfter` or `generateNKeysBetween` (`lib/ordering.ts`), not hand-typed strings. The Board's moves throw on a malformed neighbour key (task 08).
- `tasks.created_by` defaults to `auth.uid()` and a policy requires it to match on insert (task 02). A seeding function inserting Tasks for the visitor should set it explicitly rather than rely on the default.
- To drive a signed-in session in a script, see "Testing auth without Google" in the task 03 handoff.

## Handoff

Status: **done** locally. Every Acceptance item was run and observed against the local stack. The hosted project still needs the steps under "Before the Netlify deploy", which only the user can do.

### Verified

- **pgTAP** (`supabase/tests/database/demo-session.test.sql`, 54 tests; the Members and Tasks suite still passes, 66 tests): personas, the sandbox in both roles, isolation, persona-only Invite, the hint, a hand-crafted delete and Member removal as a Member visitor, and the cleanup.
- **Production build against the local stack, driven by a throwaway Playwright script** (not committed; task 10's suite should cover these): two visitors signed in at once, one as Member and one as Owner.
  - Member: sees "Website relaunch" with the Board and four Members, has no Delete project or Remove controls, and a REST `DELETE` of the Project and of Members with their own token returns no rows and removes nothing.
  - Owner: has Delete project and Remove, sees the hint, invites `jordan@demo.invalid` and Jordan appears as a Member, and the hint goes away.
  - Invite of a real User's email and of an unknown email show the same "No user has that email address."
  - Isolation: the Owner's token reads none of the Member's Project or Tasks over REST, sees exactly one Project, and `/projects/<other id>` is "Project not found".
- `typecheck`, `lint`, Prettier and Vitest (116 tests) pass; `npm run build` succeeds.
- **Not verified:** `Sb-Forwarded-For` taking effect. The local stack has no setting for IP forwarding, so Supabase ignores the header there. `clientIp` is unit-tested and the no-address path (local) works end to end; a hand-made secret-key sign-up carrying the header got 200 from GoTrue, but the app itself never sent it here, because there is no Netlify header locally. Check it on the hosted project once forwarding is on.

### What exists

- `supabase/migrations/20261203100000_demo_session.sql`:
  - Four persona rows in `auth.users` (fixed UUIDs `dea00000-0000-4000-8000-00000000000{1..4}`: Alex Rivera, Sam Okafor, Priya Nair, Jordan Meyer, `*@demo.invalid`), banned until 9999 and with no password or identity, so none can sign in. `public.demo_personas` lists them with a `rank` and `joins_sandbox`; Jordan (rank 4) is the one outside every sandbox. RLS is on and no role has a grant, so only the security definer functions read it.
  - `is_demo_session()`: true when the token's `is_anonymous` claim is true.
  - `start_demo_session(p_role)`: security definer. Creates "Website relaunch", its Members (the visitor, and the three personas; the first persona owns it when the role is `member`) and nine Tasks. Errors: `28000` not signed in, `42501` not an anonymous sign-in, `TD003` the caller already has a Project.
  - `invite_member` replaced: in a Demo Session the lookup joins `demo_personas`, so a real User's email raises the same `TD001` as an unknown one. The check is in the function, not the UI. Outside a Demo Session nothing changed.
  - `demo_invite_hint(p_project_id)`: the first persona who is not a Member of the Project, or null outside a Demo Session, for a non-Member, or once all are in.
  - `cleanup_demo_sessions(p_max_age)`: deletes the Projects that stale anonymous Users belong to, then the Users. Not executable by `anon` or `authenticated`. Scheduled hourly as the `demo-cleanup` pg_cron job, which the migration creates after `create extension pg_cron`.
- `lib/demo.ts` (`parseDemoRole`), `lib/client-ip.ts` (`clientIp`), each with a test.
- `lib/supabase/forwarded.ts`: `createForwardedAuthClient`, a server client built on `SUPABASE_SECRET_KEY` that sends `sb-forwarded-for`. Only `startDemoSession` uses it, for the one sign-in call.
- `lib/data/session.ts`: `startDemoSession(role, clientIp)` signs in anonymously and calls `start_demo_session`; if seeding fails it signs the visitor out and returns null. `lib/data/members.ts`: `getDemoInviteHint`.
- `app/sign-in/`: the `startDemo` action, `_components/demo-buttons.tsx` (two submit buttons, "Try the demo as Owner" and "Try the demo as Member", with a pending state) and a demo section on the page. A successful start redirects to the new Project. Failure goes to `/sign-in?error=demo`.
- The Project page asks for the hint only when `user.is_anonymous`, and the Invite form shows it in place of "They must already have an account."
- `supabase/config.toml` enables anonymous sign-ins locally. `database.types.ts` is regenerated.

### Decisions and deviations

- **Sandbox age is 24 hours from the visitor's sign-in**, checked hourly. Long enough for a reviewer to come back the next morning, short enough to keep the table small. Change it by passing a different `p_max_age` in the cron job (`select cron.schedule('demo-cleanup', ...)` replaces the job by name).
- **`Sb-Forwarded-For` needs a secret API key**, which the task did not say. Supabase honours the header only on a request made with a `sb_secret_...` key, and the secret key bypasses RLS. So the app now has a server-only `SUPABASE_SECRET_KEY`, used by `createForwardedAuthClient` and nothing else, and every data call still goes through the publishable-key client. It is in `.env.example`. A missing key throws only when someone starts a demo.
- **The visitor's IP is read from `x-nf-client-connection-ip` only**, which Netlify sets (from its docs, not observed here), and not from `x-forwarded-for`, whose first entry the client chooses. Trusting that would let a visitor skip the anonymous sign-in limit by sending a new address each time. Locally there is no such header, so nothing is forwarded.
- **Seed position keys are typed into the SQL** (`a0` to `a3` per column), not generated by `lib/ordering.ts`, because SQL cannot call it. They are what `generateNKeysBetween(null, null, 4)` returns, and the Board's moves accept them.
- `created_by` is set explicitly on every seeded Task, as the earlier note asked.
- A visitor who already has a Project cannot start a second sandbox (`TD003`), so one anonymous User cannot fill the database through this function. (`create_project` is still open to them, as it is to any signed-in User.)
- **Anonymous sign-in limit.** Supabase's default is 30 per hour per IP, with a bucket of 30. With forwarding on, that is per visitor, which is plenty. Without it every visitor shares Netlify's address and the demo would stop for everyone after 30 starts in an hour. Visitors behind one shared address (an office or a conference network) share 30 an hour between them, which is enough for a portfolio. A refused start shows "The demo could not be started. Try again in a moment."
- Personas are findable by a real User's Invite too. That is harmless: nobody can sign in as one.

### Before the Netlify deploy (user-only)

1. Push the migration: `npx supabase db push --remote`. It runs `create extension pg_cron`; if the hosted project refuses, enable pg_cron under Database > Extensions and push again.
2. Authentication > Sign In / Providers: turn on **Allow anonymous sign-ins**.
3. Authentication > Rate Limits: turn on **IP Address Forwarding**.
4. Add `SUPABASE_SECRET_KEY` (the project's secret API key, `sb_secret_...`) to the Netlify site's environment, as a secret that is not exposed to the browser, and to `.env.local` if you run `npm run dev` against the hosted project.

### Gotchas

- **`supabase start` pins PostgREST from `supabase/.temp/rest-version`**, written by `supabase link`. It said `v17.1`, which is not published, so a fresh `supabase start` failed pulling the image. The local copy of that file now says `v16.6` (the image already on the machine). It is untracked, and `supabase link` rewrites it.
- Changing `config.toml` needs `supabase stop` and `supabase start` before GoTrue sees it. The data survives.
- A visitor who is signed in and visits `/sign-in` is bounced to `/`, so the demo buttons only show to someone signed out. Sign out ends the Demo Session for that browser, and the sandbox stays until the cleanup removes it.
- In pgTAP, `now()` is the transaction's start, so a row created in the test has `created_at = now()` and `created_at < now() - interval '0'` is false. The cleanup test backdates its fixture instead.
