# 07: Board and Tasks

## Goal

Each Project has a Board with three fixed columns, and Members can create, edit and delete Tasks on it.

## Depends on

5.

## Scope

- The Board route: three columns (To do, In progress, Done) as Server Components, ordered by the Task's position key.
- A Task card: title, Priority badge, Deadline, Overdue style, Assignee avatar. Overdue is computed by the shared client-side function from task 05, so the server renders a plain date and the style appears after mount.
- Create Task (title required, optional plain-text description, Priority, Deadline, Assignee from the Project's Members). A new Task goes to the bottom of To do.
- Edit Task in a Dialog, and delete with a confirmation. Any Member can do all of it.
- The ordering utility: generate a key after the last Task, and between two keys. Use a maintained fractional-indexing library or implement one, and record the choice. Task 08 uses it for moves.
- Change Status from the edit Dialog for now. Drag-and-drop is task 08.
- A refresh on window focus so a Member sees other Members' changes (no realtime).

## Out of scope

Drag-and-drop, the "Move to…" menu, optimistic updates (task 08). Filters and a cross-Project view (follow-ups).

## Acceptance

- A Member can create, edit and delete a Task, and the change shows after a reload for another Member.
- A new Task appears at the bottom of To do. Tasks keep their order across reloads.
- A Task can only be assigned to a Member of that Project.
- Unit tests cover the ordering utility (append, between, many inserts in one gap) and the Overdue display on the card (due yesterday, today, tomorrow, Done).
- The Board is usable at 375px width, with the columns scrolling horizontally.
- Vitest, typecheck and lint pass.

## Handoff

Done. Typecheck, lint, Prettier and Vitest (81 tests) pass. Every Acceptance item was run against the local stack with a throwaway Playwright script (26 checks, all passed; not committed, and task 10's suite should cover these flows). The existing Playwright suite was not re-run. Task 08 has since reworked the Board's columns and cards; this file describes what task 07 built and marks what 08 changed.

### Verified

- **Create, edit, delete**: the Owner and a plain Member each did all three. A blank title shows an inline error. Another Member sees the changes after a reload, and the Board refreshes on its own when the window gains focus.
- **Order**: three new Tasks land at the bottom of To do in creation order and keep it across a reload. Editing a Task's fields leaves its place alone; changing its Status in the Edit dialog puts it at the bottom of the new column.
- **Assignee**: the form offers only the Project's Members. A hand-crafted Server Action with another User's id, and a direct REST update, are both refused (SQLSTATE `23503`), and no Task is created.
- **Overdue**: a Task due yesterday shows an "Overdue" badge after hydration, and the server HTML has none. Due tomorrow and Done Tasks show none.
- **Delete**: asks for confirmation inside the Edit dialog. "Keep task" goes back with typed edits intact, and focus moves into the confirmation and back.
- **375px**: the columns scroll sideways (`scrollWidth` above `clientWidth`) and the page itself does not.
- **Axe** on the Project page and the Edit dialog, light and dark: no violations (run after the dialog's open animation finishes).

### What exists

- `lib/ordering.ts`: `keyAfter`, `keyBefore` and `keyBetween` over the **`fractional-indexing`** package (rocicorp, v4, default alphabet), chosen over writing one because key generation has subtle edge cases (integer-part growth, midpoints) and the package is small and maintained. Its keys sort bytewise, which is why `tasks.position` is `collate "C"`. **Task 08 uses `keyBetween` for moves.** `keyBetween` throws when the neighbours are equal or reversed, so a caller with stale neighbours fails loudly.
- `lib/task-input.ts`: `parseTaskInput`, mirroring the `tasks` CHECK constraints (code points, as Postgres counts) and validating the Deadline as a real calendar date. `lib/task-options.ts`: `STATUSES`, `PRIORITIES` and their labels, for the forms, the columns and task 08's menu. `lib/deadline.ts`: `formatDeadline` (no `Date`, so the server and browser agree) and `deadlineDisplay`, which the card uses. `lib/task-errors.ts`: names SQLSTATE `23503` (Assignee not a Member) and `42501` (RLS).
- `lib/data/tasks.ts`: `listTasks` (by `position`, then id), `createTask`, `updateTask`, `deleteTask`. Writes return `{ ok: false, reason }` for the named failures and throw otherwise. `updateTask` reads the current Status first and writes a new `position` only when it changes. Update and delete filter on both the Task id and the Project id.
- `app/(app)/projects/[projectId]/actions.ts`: `createTaskAction`, `updateTaskAction` and `deleteTaskAction` beside the Member actions. They revalidate the Project page and home, whose counts depend on Tasks.
- `projects/[projectId]/_components/`: `board.tsx` (the heading, New task and `RefreshOnFocus`; a Server Component), `deadline-label.tsx` (client: the Overdue badge), `task-form-dialog.tsx` (create and edit, with delete confirmation), `refresh-on-focus.tsx`, and their `.css.ts`. The page renders the Board between the header and the Members panel. **Changed by task 08:** the columns moved into the client `board-columns.tsx`, and `task-card.tsx` became a client component with a drag handle and a "Move to…" menu.

### Decisions and deviations

- A Task with Priority None shows no badge, to keep cards quiet; the other three show "High priority" and so on.
- Cards showed only the Edit control. Task 08 added the drag handle and "Move to…" menu to the footer.
- The delete confirmation lives in the Edit dialog and not in a second dialog. The edit form stays mounted but hidden under it.
- Two Members appending at the same moment can get the same key. That is harmless, because the Board orders by key and then id. Task 08 should not assume keys are unique.
- The refresh on focus waits at least 2 seconds between refreshes, because a tab switch fires `focus` and `visibilitychange` together. It uses `router.refresh()`, which keeps client state, so an open dialog and its typed text survive.

### Gotchas

- A `display: grid` class does not defeat the `hidden` attribute here, because `global.css.ts` sets `[hidden] { display: none !important }`.
- A Server Component can render a Client Component and pass it plain props, and the Task row is trimmed to the fields the dialog needs before it crosses. (At the end of this task `TaskCard` was the Server Component doing that for `TaskFormDialog` and `DeadlineLabel`; it is now itself a client component under `BoardColumns`.)
- Another `next dev` may already hold port 3000 and `.next/dev`. Use a different `-p` for a production smoke run.
