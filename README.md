# Task Dashboard

A multi-project task manager: Users create Projects, invite other Users to them, and organise work as Tasks on each Project's Board.

Live: <https://task-dshbrd.netlify.app/>

## What it demonstrates

1. **Optimistic updates over a typed data layer.**
2. **Accessible drag-and-drop** with a keyboard mode and a "Move to…" menu, usable on a phone.
3. **A Vanilla Extract design system** with typed tokens and recipes, and light and dark themes that follow the system setting.

Authorization is row-level security in Postgres, not checks in application code: the UI hides controls a role cannot use, and the database enforces them regardless ([ADR 0002](docs/adr/0002-supabase-rls-as-authorization-boundary.md)).

## Status

The build is split into ten tasks; [`docs/plan/README.md`](docs/plan/README.md) is the source of truth for their status.

| Done                                                                                  | Still to build                                     |
| ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Scaffold and Netlify deploy                                                           | Demo Session, the "Try the demo" sandbox (09)      |
| Database schema, RLS and pgTAP policy tests                                           | End-to-end tests, accessibility pass, release (10) |
| Google sign-in and sessions                                                           |                                                    |
| Design system: tokens, primitives, `/showcase` with axe and keyboard tests            |                                                    |
| App shell and Projects: list with open and Overdue counts, create, edit, Owner delete |                                                    |
| Members and Invite: Members panel, Invite by exact email, Owner removes Members       |                                                    |
| Board and Tasks: three fixed columns, create, edit, delete, Overdue, refresh on focus |                                                    |
| Drag-and-drop and optimistic updates: pointer, keyboard and a "Move to…" menu         |                                                    |

A Project page shows its details, the Board and the Members panel. The sign-in page's "Try the demo" button is still disabled until the Demo Session is built.

## Stack

Next.js 16 (App Router, Server Components and Server Actions) on Turbopack, React 19, TypeScript, Supabase (Postgres and Auth), Vanilla Extract, dnd-kit, Vitest, Playwright and axe-core, deployed on Netlify.

## Getting started

You need Node 22.12 or later (`.nvmrc`; the Vanilla Extract Turbopack plugin fails on Node 20.10) and a Supabase project.

```sh
npm install
cp .env.example .env.local   # then fill in the two Supabase values
npm run dev
```

Open <http://localhost:3000>. Sign-in is Google only, so the Supabase project needs the Google provider enabled (with an OAuth client) and `http://localhost:3000/**` in its redirect URLs. The Google client ID and secret live in the Supabase dashboard, not in `.env.local`. Apply the schema to a linked project with `npx supabase db push --remote`.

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

`npm run test:e2e` reads `PORT` (default 3000) and sets `SHOWCASE=1` so the design-system showcase is served. The showcase at `/showcase` is available under `npm run dev`, and in a production build only with `SHOWCASE=1`, so the deployed site does not have it.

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
