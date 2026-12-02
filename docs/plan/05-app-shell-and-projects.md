# 05: App shell and Projects

## Goal

A signed-in User sees their Projects and can create, edit and delete them.

## Depends on

02, 03, 04.

## Scope

- The app shell: header with the signed-in User's name, avatar and sign-out.
- The home screen: the Project list, each showing a count of open Tasks and a count of Overdue Tasks. Empty state included.
- **Overdue is viewer-local** (design summary). The server can't know the viewer's date, so it returns open Tasks' Deadlines per Project and a small client component computes the Overdue count after mount. Put the Overdue calculation in one shared pure function with unit tests, because task 07 uses it too.
- Create a Project (name required, description optional). The creator becomes Owner and Member.
- Edit name and description (any Member). Delete (Owner only, type-the-name confirmation, hard delete).
- Server Actions for each mutation, with input validation and typed results. Controls the role can't use are hidden, and the database rejects them regardless.
- Loading and error states for each route.

## Out of scope

Members and Invite (06), the Board (07).

## Acceptance

- As two Users: the Owner can create, edit and delete a Project. The other User, once a Member, can edit it but sees no delete control, and a hand-crafted delete request is rejected.
- A User never sees a Project they aren't a Member of, including by guessing its URL.
- The Overdue count is correct for a Task due yesterday, today and tomorrow, and excludes Done Tasks. Unit tests cover this.
- Vitest, typecheck and lint pass.

## Handoff

Done. Typecheck, lint, Prettier, Vitest (51 tests) and Playwright (the existing 24) pass. Every Acceptance item was run against the local stack with a throwaway Playwright script (39 checks, passed twice; the script is not committed, and task 10's suite should cover these flows).

### Verified

- **Owner**: creates a Project from the empty state (a blank name is refused with a field message and the typed description survives), is redirected to the Project page and shown as Owner, and sees the delete control. Deleting needs the exact name typed: the button stays disabled for a wrong name. The Project and its Tasks are gone afterwards, and the Member loses access.
- **Member** (invited by the Owner): sees the Project on home, sees no delete control, and can edit the name and description. The Owner sees the edit.
- **Hand-crafted delete as the Member**: a REST `delete` removes nothing, and a Server Action POST that replays the Owner's delete form fields with the Member's cookies and the right name deletes nothing and reports "Only the Owner can delete a project."
- **Outsider** (not a Member): home is empty, `/projects/<id>` shows "Project not found" with none of the Project's content in the HTML, a malformed id also shows it (no 500), and REST reads and updates match no rows.
- **Overdue**: with Tasks due yesterday (to do and in progress), today, tomorrow, no Deadline, and an old Done one, the card shows "5 open" and "2 overdue". `lib/overdue.test.ts` covers yesterday, today, tomorrow, Done, no Deadline, month and year boundaries, and the local-date helper.
- Axe on home and on the Project page, in both themes: no violations. I also looked at both screens in light and dark and at 390px wide.

### What exists

- `app/(app)/`: a route group for signed-in routes. `layout.tsx` calls `requireUser()` and renders `AppHeader` (name, avatar, sign-out) and the `<main>`; pages inside must not render their own `<main>`. `/sign-in` and `/showcase` stay outside it. `page.tsx` is home, `loading.tsx` and `error.tsx` cover every route in the group (so the Project page too, inside the shell), `projects/[projectId]/` has the page, its own `loading.tsx` and a `not-found.tsx`.
- `app/(app)/projects/actions.ts`: `createProjectAction`, and `updateProjectAction` and `deleteProjectAction`, which take the Project id as a bound first argument (`action.bind(null, id)`). Each re-checks the session, validates, and returns `FormResult` (`lib/action-result.ts`) or redirects. A failure echoes the submitted values, because React resets an uncontrolled form when its action finishes.
- `lib/data/projects.ts`: `listProjects`, `getProject` (null for "not found or not a Member", which look the same; includes `isOwner`), `createProject` (the `create_project` RPC), `updateProject`, `deleteProject`. Update and delete report whether RLS matched a row, since RLS filters silently. They throw on a database error.
- `lib/overdue.ts`: `localDateString`, `isOverdue`, `countOverdue`. **Task 07 uses these**; do not write a second Overdue calculation.
- `components/use-local-today.ts`: `useLocalToday()` returns today's local date, or `null` on the server and during hydration (`useSyncExternalStore` with a `null` server snapshot). Render nothing date-dependent while it is `null`.
- `app/(app)/_components/overdue-count.tsx`: the client component that adds the Overdue count after mount. `listProjects` returns each Project's open Tasks (`deadline` and `status` only) for it.
- `lib/project-input.ts`: `parseProjectInput`, mirroring the `projects` CHECK constraints, counting code points as Postgres does. `lib/is-uuid.ts`: `isUuid`, used so a guessed `/projects/abc` is "not found" and not a Postgres error.
- `app/(app)/_components/form-dialog.tsx`: a trigger Button plus a Dialog around a form; the form remounts on every open. `project-form-dialog.tsx` is create and edit; `projects/[projectId]/_components/delete-project-dialog.tsx` is delete.
- Design-system additions: `DialogActions` in `components/ui/dialog.tsx` (buttons inside a form in the Dialog body, where `useFormStatus` works) and `components/ui/submit-button.tsx` (`SubmitButton`, a Button that shows busy while its form's action runs). Both are for later tasks' forms too.

### Decisions and deviations

- The Project page was only a header (name, Owner or Member badge, description, Edit, and Delete for the Owner) when this task ended. Task 06 added the Members panel and task 07 the Board between them; see their handoffs.
- Creating a Project redirects to its page. Edit closes the dialog and refreshes in place. Delete redirects home.
- Validation messages are inline in the form, and a request-level failure shows in an error `Toast` inside the form. A toast raised over a modal cannot be dismissed by hand (task 04), so errors that happen inside a dialog stay inline.
- The Overdue count shows "0 overdue" as plain text, and a red badge when above zero. It appears after hydration, so the card's last line fills in a moment after the first paint.
- The home query embeds each Project's open Tasks, so it sends one small row per open Task. That is fine for a demo; a view or RPC returning counts and Deadlines would replace it if Boards grow large.
- The Project page returns HTTP 200 with the not-found UI, not 404. `loading.tsx` makes it stream, and Next keeps the status once streaming has started (it adds `noindex`). The content is what matters here: nothing about the Project is sent.

### Gotchas

- In this Next version the `error.tsx` prop is `retry`, not `reset`.
- A Server Component cannot pass a function to a Client Component, so `FormDialog` (which takes a render-prop child) is used only from other Client Components.
- To run the app against the local stack, build and start with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set from `npx supabase status -o env`. Next inlines them at build time, so setting them only at `next start` does nothing. Rebuild without them afterwards if you want a build for the hosted project.
- Playwright's `isVisible()` does not wait. After a navigation use `waitFor`, because `loading.tsx` shows first.
