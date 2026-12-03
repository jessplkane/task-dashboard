# Task Dashboard

A multi-project task manager: Users create Projects, invite other Users to them, and organise work as Tasks on each Project's Board.

Live: <https://task-dshbrd.netlify.app/>

## What it demonstrates

1. **Optimistic updates over a typed data layer.**
2. **Accessible drag-and-drop** with a keyboard mode and a "Move to…" menu, usable on a phone.
3. **A Vanilla Extract design system** with typed tokens and recipes, and light and dark themes that follow the system setting.

Authorization is row-level security in Postgres, not checks in application code: the UI hides controls a role cannot use, and the database enforces them regardless ([ADR 0002](docs/adr/0002-supabase-rls-as-authorization-boundary.md)).

## What it does

- **Projects and Members.** A User creates Projects, sees only the ones they are a Member of, and lists them with open and Overdue counts. The Owner renames, deletes (type-the-name confirm) and removes Members; any Member can rename and invite.
- **Invite** adds an existing User by exact email address. It takes effect at once, with no accept step.
- **Board and Tasks.** One Board per Project with three fixed columns (To do, In progress, Done) and Tasks with a Priority, a date-only Deadline, an Assignee and an Overdue badge computed in the viewer's own calendar.
- **Moving Tasks** by pointer, by keyboard, or from a "Move to…" menu. A move shows at once and rolls back if the server refuses it.
- **Demo Session.** "Try the demo" gives any visitor a private, freshly seeded Project in which they choose to be Owner or Member. Invite in a Demo Session finds only four sample teammates, and sandboxes are deleted after a day.

The design and why are in [`docs/design-summary.md`](docs/design-summary.md). [`docs/plan/README.md`](docs/plan/README.md) holds the task plan the build followed, and every task is done.

## Stack

Next.js 16 (App Router, Server Components and Server Actions) on Turbopack, React 19, TypeScript, Supabase (Postgres and Auth), Vanilla Extract, dnd-kit, Vitest, pgTAP, Playwright and axe-core, deployed on Netlify.

## Getting started

You need Node 22.12 or later (`.nvmrc`; the Vanilla Extract Turbopack plugin fails on Node 20.10).

### Fastest: the local Supabase stack

This needs only Docker and no Google credentials, and you sign in with "Try the demo". The Supabase CLI needs `docker` on PATH (Docker Desktop does not add it on macOS).

```sh
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
npm install
npx supabase start               # applies the migrations, and turns anonymous sign-ins on
npx supabase status -o env       # prints the API URL and keys for the next step
cp .env.example .env.local       # then set the three values below from that output
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` (`API_URL`), `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`PUBLISHABLE_KEY`) and `SUPABASE_SECRET_KEY` (`SECRET_KEY`) in `.env.local`. Open <http://localhost:3000> and choose "Try the demo as Owner" or "as Member".

### Against a hosted Supabase project

Create a project, put its URL, publishable key and secret key in `.env.local`, and apply the schema with `npx supabase db push --remote`. Then, in the dashboard:

- **Authentication > Sign In / Providers:** turn on the Google provider (with an OAuth client; its ID and secret live in the dashboard, not in `.env.local`) and **Allow anonymous sign-ins** for the Demo Session.
- **Authentication > URL Configuration:** add `http://localhost:3000/**`, and your deployed URL's `/**`, to the redirect URLs.
- **Authentication > Rate Limits:** turn on **IP Address Forwarding**. Anonymous sign-ins are limited to 30 an hour per IP, and without forwarding every visitor counts as Netlify's server. The app sends the visitor's IP with the secret key, which is the only thing `SUPABASE_SECRET_KEY` is used for; it is server-only and bypasses RLS, so never prefix it `NEXT_PUBLIC_`.
- **Database > Extensions:** `pg_cron` runs the hourly cleanup of stale Demo Sessions. The migration enables it.

Set the same three variables in the Netlify site's environment.

### Local database

`supabase/` holds the CLI config, migrations and pgTAP tests. The local stack needs Docker, and the Supabase CLI needs `docker` on PATH (Docker Desktop does not add it on macOS):

```sh
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
npx supabase start
npm run db:reset    # apply the migrations
npm run db:test     # run the pgTAP policy tests
npm run db:types    # regenerate lib/supabase/database.types.ts after a migration
```

Next inlines `NEXT_PUBLIC_*` variables at build time, so to run a production build against the local stack, set them for `npm run build`, not only `npm start`.

## Scripts

| Command                                   | Does                                                                               |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`                             | Dev server                                                                         |
| `npm run build` / `npm start`             | Production build and server                                                        |
| `npm test`                                | Vitest unit tests                                                                  |
| `npm run test:e2e`                        | Playwright against a production build (run `npx playwright install chromium` once) |
| `npm run typecheck`                       | TypeScript 7 `tsc --noEmit`                                                        |
| `npm run lint`                            | ESLint                                                                             |
| `npm run format`                          | Prettier                                                                           |
| `npm run db:reset`, `db:test`, `db:types` | Local database, as above                                                           |

`npm run test:e2e` builds and serves the production build, so it needs `npx playwright install chromium` once. It reads `PORT` (default 3000) and sets `SHOWCASE=1` so the design-system showcase is served. The showcase at `/showcase` is available under `npm run dev`, and in a production build only with `SHOWCASE=1`, so the deployed site does not have it.

## Tests

Three layers, each testing what it is best placed to prove.

- **pgTAP** (`npm run db:test`, in `supabase/tests/database/`) tests the authorization boundary directly in Postgres: who can read, write and delete what, Invite, the Demo Session's sandbox, its persona-only lookup and the cleanup. It needs the local stack running.
- **Vitest** (`npm test`) tests the pure logic in `lib/`: Overdue, position keys, the Board's move reducer, input validation.
- **Playwright** (`npm run test:e2e`, in `e2e/`) drives the real app in a browser, always through a Demo Session, so it needs no Google credentials. Where something is forbidden it checks that the control is hidden **and** that a hand-crafted request is refused by the database. Specs cover sign-in redirects and sign-out, the Demo Session as Member and as Owner (Invite, Assignee, Task edits, pointer, keyboard and menu moves, rollback of a refused move, deleting a Project), isolation between two simultaneous sessions, and axe accessibility checks of the sign-in page, Project list and Board in light and dark themes, beside the design-system showcase's own.

By default Playwright builds the app and runs it against the local Supabase stack (`npx supabase start`), whose URL and keys `e2e/env.ts` reads from `npx supabase status -o env`. To run it against a deployed site instead (the design-system showcase is not deployed, so name the other specs):

```sh
E2E_BASE_URL=https://your-site.example \
E2E_SUPABASE_URL=https://<project-ref>.supabase.co \
E2E_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... \
npx playwright test e2e/auth.spec.ts e2e/a11y.spec.ts e2e/demo-*.spec.ts
```

The Supabase values are the public ones the site already ships. The tests use them to send the visitor's own token to the REST API, never a secret key. Each Demo Session spends one anonymous sign-in (30 an hour per IP by default), so the specs start a few and share them; a full run starts about eight. The local stack's limit is raised to 300 in `supabase/config.toml`.

## Trade-offs

- **Exact-email Invite lets a signed-in User confirm that an email has an account.** Invite finds a User by their exact address and says "No user has that email address." otherwise, so anyone signed in with Google can probe addresses one at a time. Autocomplete over all Users would be worse, because it shows strangers each other's names and emails, so there is none. In a Demo Session the lookup matches only the four sample teammates, enforced in the database, so a visitor cannot probe real Users at all.
- **Anonymous sign-ins can be started by anyone.** They are limited per IP, and stale sandboxes are deleted on a schedule.
- **No realtime.** Members see each other's changes on refresh or when the window regains focus, and concurrent edits are last-write-wins.

Features left out on purpose are in [`docs/follow-ups.md`](docs/follow-ups.md).

## Project layout

| Path             | Holds                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`           | Routes, layouts and Server Actions. Signed-in routes are in the `(app)` group.                                                        |
| `lib/data/`      | The typed data layer, the only code that calls Supabase tables and RPCs.                                                              |
| `lib/`           | Pure logic with a unit test beside it (Overdue, ordering, Board moves, input validation, avatars), and the Supabase client factories. |
| `components/ui/` | The design system: theme contract, global styles and primitives.                                                                      |
| `supabase/`      | Migrations and pgTAP policy tests.                                                                                                    |
| `e2e/`           | Playwright specs.                                                                                                                     |

## Documentation

- [`CONTEXT.md`](CONTEXT.md): the glossary. Code, SQL and UI copy use these terms (Project, Member, Owner, Task, Status, Overdue and so on).
- [`docs/design-summary.md`](docs/design-summary.md): the settled design and why. Decision records are in [`docs/adr/`](docs/adr/), and deferred scope is in [`docs/follow-ups.md`](docs/follow-ups.md).
- [`docs/plan/`](docs/plan/README.md): the task plan, with each task's scope, acceptance criteria and handoff notes.
- [`AGENTS.md`](AGENTS.md): conventions and tooling gotchas for anyone, human or agent, working in the repo.
