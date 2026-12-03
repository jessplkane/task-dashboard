# Task Dashboard

A portfolio demo: a multi-project task manager on Next.js 16, Supabase, Vanilla Extract and Netlify.

## Status

The build is complete and deployed. New work starts from `docs/follow-ups.md` (deferred scope) or a user request. The decisions behind the design are in `docs/design-summary.md` and `docs/adr/`; the task-by-task build log was removed once it was done, and `git log` has it.

## Reference

- **Glossary**: `CONTEXT.md`. Use its terms in code, SQL, UI copy and commits.
- **Settled design**: `docs/design-summary.md`. The reasoning behind it is in `docs/adr/`, and deferred scope is in `docs/follow-ups.md`. Reopen a decision only when the user does.
- **Next.js 16** differs from training data. Read `node_modules/next/dist/docs/` before writing Next code.
- **Node 22.12 or later** (`.nvmrc`). The Vanilla Extract Turbopack plugin fails on Node 20.10.

## Conventions

Folder layout. The tree shows what exists; this is where new code goes.

- **`app/`**: routes, layouts and Server Actions (`actions.ts` beside the route that uses them). Route-private UI goes in `app/<route>/_components/`. No Supabase calls here except through `lib/data/`. Signed-in routes live in the `app/(app)/` route group, whose layout supplies the header and `<main>`; `/sign-in` and `/showcase` sit outside it.
- **`lib/data/`**: the typed data layer and the only code that calls Supabase tables or RPCs. Server Components and Server Actions import from here; Client Components reach it only through Server Actions (the Board's `BoardColumns` calls `moveTaskAction`). `lib/supabase/` holds the client factories (browser and server).
- **`lib/`**: pure logic with its unit test beside it as `*.test.ts`: Overdue (`overdue.ts`), position keys (`ordering.ts`), the Board's move reducer (`board.ts`), and input validation (`project-input.ts`, `task-input.ts`, `invite.ts`). Keep it free of React and Supabase imports so it stays testable under Vitest's node environment.
- **`components/`**: shared UI used by more than one route, including design-system primitives.
- **Styles**: Vanilla Extract. A component's `*.css.ts` sits beside it. The theme contract is `components/ui/theme.css.ts` (`vars`); every style reads tokens from it and hard-codes no colour, size or duration. Primitives live in `components/ui/` as recipes with typed variants, and `/showcase` renders them all (see `lib/showcase.ts`).
- **`supabase/`**: CLI config, `migrations/`, and pgTAP policy tests in `supabase/tests/`.
- **`e2e/`**: Playwright specs (`*.spec.ts`) and their helpers. Vitest ignores this folder. Every spec signs in through "Try the demo", so none needs Google. They run against the local stack by default, or a deployed site with `E2E_BASE_URL` (see README, "Tests").

Tooling gotchas.

- `typescript` is aliased to `@typescript/typescript6` because typescript-eslint cannot load TypeScript 7. `npm run typecheck` still runs the TypeScript 7 `tsc`, from the `@typescript/native` alias. Drop both aliases once typescript-eslint supports 7.1 or later.
- Linting is `eslint .` (flat config). `next lint` no longer exists in Next 16.
- `npm run test:e2e` builds and serves the production build, so it needs `npx playwright install chromium` once.
- Formatting is Prettier (`npm run format`). `eslint-config-prettier` turns off conflicting lint rules.
- The Supabase CLI needs `docker` on PATH, and Docker Desktop does not add it: `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` before `supabase start`, `status` or `db` commands.
- `NEXT_PUBLIC_*` variables are inlined at build time, so to run the production build against the local Supabase stack, set them for `npm run build`, not only `next start`.
- `npm run test:e2e` honours `PORT` (default 3000). With `CI` set it refuses to reuse a server already on the port and retries failures, which hides flakiness: run with `CI=` to see it.
- Vanilla Extract rejects child selectors such as `& > *` in `selectors`; use `globalStyle` for them. A `'use server'` file can export only async functions, so share constants from another file.
- A Server Component cannot pass a function to a Client Component (`Menu` `items`, `Toast` `onDismiss`, `FormDialog`'s render-prop child). Build those in a Client Component. `Dialog` must stay mounted and be driven by `open`, or the browser loses its focus return.
- In this Next version `error.tsx` receives `retry`, not `reset`. The Project page returns 200 with the not-found UI, because `loading.tsx` streams and Next keeps the status once streaming has started.
- Playwright: a test that presses keys right after `goto` can run before hydration, so wait for `networkidle`. `isVisible()` does not wait, and `loading.tsx` shows first, so use `waitFor` after a navigation. Next's route announcer is an empty `role="alert"` on every page.
- Local Supabase: `supabase start` pins PostgREST from `supabase/.temp/rest-version`, written by `supabase link`. If it names an image that is not published, the start fails pulling it; put a tag you have locally in that untracked file. Changing `supabase/config.toml` needs `supabase stop` and `start`.

Auth and deploy gotchas.

- **Netlify copies the request's query onto a redirect whose `Location` has none**, which put the one-time OAuth `code` in the address bar. `guardRedirectQuery` (`lib/guard-redirect-query.ts`) adds the documented dummy query string. It cannot be reproduced locally.
- Build redirects in actions and Route Handlers from `requestOrigin(await headers())`, not `request.url`, which is the server's own origin. Supabase rejects any `redirectTo` that is not in its allow-list, silently falling back to the Site URL.
- The post-sign-in destination travels in the `auth-next` cookie, not the OAuth redirect URL, because a query string can stop an allow-list entry matching. Use `getUser()`, never `getSession()`, to read the signed-in User; the proxy's `getClaims()` check is a UX shortcut, not the boundary.
- The Google client ID and secret live in the Supabase dashboard, not in app variables.
- `SUPABASE_SECRET_KEY` bypasses RLS and is used for the anonymous sign-in only ([ADR 0003](docs/adr/0003-demo-session-sandbox-and-personas.md)). Never use it for data.

Database notes.

- Clients cannot insert into `projects` or `members`. Writes go through the `create_project` and `invite_member` functions, which keep "exactly one Owner" true. Removing a Member is a plain delete, allowed for the Owner only.
- `invite_member` errors by SQLSTATE: `42501` not a Member, `TD001` no such user, `TD002` already a Member. The Demo Session's `start_demo_session` adds `TD003` (sandbox already started). Assignee not a Member is `23503`.
- Column privileges are part of the policy: Members update only a Project's `name` and `description`; a Task's `project_id` and `created_by` are fixed after insert. The Assignee must be a Member through a composite foreign key that sets `assignee_id` null when the Member is removed.
- `tasks.position` is `text collate "C"` (fractional-indexing keys sort bytewise) and is not unique: order by `position`, then `id`. Seed keys in SQL by hand only when `lib/ordering.ts` cannot be called, and use values it would produce.
- `created_by` defaults to `auth.uid()` and a policy requires it to match on insert; a `security definer` function inserting Tasks for someone else sets it explicitly.
- After a migration, run `npm run db:types`. pgTAP tests (`npm run db:test`) run in a transaction where `now()` is fixed, so a test that needs a row to be older must backdate it.
