# Task Dashboard

A portfolio demo: a multi-project task manager on Next.js 16, Supabase, Vanilla Extract and Netlify.

## Resume

**Resume** from `docs/plan/README.md`: it holds the session protocol, the task index and each task's status. Work one task per session.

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
- **`e2e/`**: Playwright specs (`*.spec.ts`). Vitest ignores this folder.

Tooling gotchas.

- `typescript` is aliased to `@typescript/typescript6` because typescript-eslint cannot load TypeScript 7. `npm run typecheck` still runs the TypeScript 7 `tsc`, from the `@typescript/native` alias. Drop both aliases once typescript-eslint supports 7.1 or later.
- Linting is `eslint .` (flat config). `next lint` no longer exists in Next 16.
- `npm run test:e2e` builds and serves the production build, so it needs `npx playwright install chromium` once.
- Formatting is Prettier (`npm run format`). `eslint-config-prettier` turns off conflicting lint rules.
- The Supabase CLI needs `docker` on PATH, and Docker Desktop does not add it: `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` before `supabase start`, `status` or `db` commands.
- `NEXT_PUBLIC_*` variables are inlined at build time, so to run the production build against the local Supabase stack, set them for `npm run build`, not only `next start`.
- `npm run test:e2e` honours `PORT` (default 3000), and with `CI` set it refuses to reuse a server already on the port.
- Vanilla Extract rejects child selectors such as `& > *` in `selectors`; use `globalStyle` for them. A `'use server'` file can export only async functions, so share constants from another file.
