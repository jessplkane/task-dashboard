# 10: End-to-end tests, a11y pass and release

## Goal

The app is proven end to end, reviewed for accessibility, documented for a reader of the repo, and deployed.

## Depends on

08, 09.

## Scope

- Playwright tests: Demo Session as Member (forbidden actions are rejected, not just hidden); Demo Session as Owner (Invite the hinted persona, assign a Task, drag a Task to Done).
- An axe pass over the sign-in page, Project list and Board, in both themes.
- A manual keyboard-only and 375px walkthrough of the Board.
- Finish the README. It exists (added after task 05 and updated through task 08) and holds the live link, the three headline skills and how to run the app. Still to do: how the tests work, the exact-email Invite trade-off (it lets a signed-in User confirm that an email has an account), a link to `docs/follow-ups.md`, and a status section that no longer lists unbuilt tasks.
- Final deploy with production environment variables. Delete dev-only scaffolding that shouldn't ship, and make sure `docs/design-summary.md` matches what was built.

## Out of scope

New features. Everything found that isn't a defect goes in `docs/follow-ups.md`.

## Acceptance

- The Playwright suite passes locally and against the deployed URL.
- Axe reports no serious or critical violations on the audited pages in either theme.
- The README exists and a reader can run the app from it on a clean machine.
- The deployed app signs in with Google and starts a Demo Session.

## Carried over from earlier tasks

- Tasks 03, 05, 06, 07 and 08 each verified their flows with throwaway Playwright scripts that were not committed; their handoffs list what each checked. Turn those into the suite: sign-in redirects and sign-out (03), Project create, edit and Owner delete with a hand-crafted Member delete rejected (05), Invite and Remove with a hand-crafted Member remove rejected (06), Task create, edit, delete and the non-Member Assignee refusal (07), and a pointer drag, a keyboard move through every column pair, the "Move to…" menu and a forced failure that rolls back (08).
- No committed test drives a real touch drag. The Board's handle sets `touch-action: none` so pointer events fire for touch, but only the menu path was exercised at 375px.
- The existing Playwright suite (the showcase) was last run at the end of task 05. Run it before relying on it.
- A script can sign in without Google by creating a User with the Auth admin API and passing `signInWithPassword` cookies to Playwright (task 03 handoff, "Testing auth without Google").
- A `next dev` server may already hold port 3000. Playwright reads `PORT`, and with `CI` set it refuses to reuse a server on the port.

## Handoff

Status: **blocked** on the hosted Supabase project, which still has anonymous sign-ins turned off. Everything that can be done and observed locally is done.

### Blocked: what is missing

- `GET <hosted>/auth/v1/settings` returns `external.anonymous_users: false`, and `POST /auth/v1/signup` with `{}` returns `anonymous_provider_disabled`. So "Try the demo" on https://task-dshbrd.netlify.app/ redirects to `/sign-in?error=demo`. Task 09's step 2 (Authentication > Sign In / Providers > **Allow anonymous sign-ins**) is not in effect on the project in `.env.local` (`uqywbq…`).
- Not checked, because the sign-in fails first: whether the task 09 migration is on the hosted database, whether IP Address Forwarding is on, and whether `SUPABASE_SECRET_KEY` is set on Netlify. The deployed run below stopped at the first of these.
- Still to do once it is fixed: run the suite against the deployed URL (command below), and the user confirms Google sign-in on the deployed site. Then set this task to `done`.

Against the deployed URL, the 12 tests that need no Demo Session passed (sign-in page, redirects, signed-out REST refusal). The other 42 failed or did not run for the reason above.

### Verified locally

- **Playwright:** 78 tests pass, run against a production build and the local stack, and 11 full runs in a row passed after the specs were stable. Earlier, 4 of 9 runs had a failure of a single test, always one that waits on a Server Action while four workers share one server; none could be reproduced afterwards, and the suite's `expect` timeout is now 10s. If a test flakes, look at the server's latency first.
- **pgTAP:** 54 + 66 tests pass.
- **Axe** (`e2e/a11y.spec.ts`): sign-in page, Project list and Board, light and dark, and the Board mid keyboard drag. No violations at any level (the helper fails on any WCAG 2.2 AA violation, not only serious and critical).
- **Walkthrough**, by a throwaway script plus screenshots at 375px with touch emulation and at 1280px with the keyboard only:
  - The page does not scroll sideways at 375px (document `scrollWidth` 375, `clientWidth` 375) and the Board's columns do. Every control is at least 32px square except the "← All projects" link (89 × 21), which axe's target-size rule accepts.
  - Tabbing from the top reaches, in order: the brand link, Sign out, the back link, the Project's Edit and Delete project, New task, the Board's scrollable region, then each card's drag handle, "Move to…" and Edit in turn, then the Members panel. Every stop shows a focus ring and nothing traps focus.
  - A keyboard-only move of one Task (Space, ArrowRight, Space) announces "Audit image sizes: In progress, position 2 of 4." and then "Dropped Audit image sizes. In progress, position 2 of 4.", and focus returns to that card's drag handle.

### What exists

- `e2e/`: `auth.spec.ts`, `demo-member.spec.ts`, `demo-owner.spec.ts`, `board.spec.ts`, `a11y.spec.ts` (plus the existing `design-system.spec.ts` and `smoke.spec.ts`), and helpers `demo.ts` (`startDemo`, `rest` for hand-crafted PostgREST calls as the visitor), `axe.ts` and `env.ts`. Every spec signs in through the real "Try the demo" button, so none needs Google or the Auth admin API. Where something is forbidden, the test checks both that the control is hidden and that a hand-crafted request is refused.
- `playwright.config.ts` builds and serves the app against the local stack by default. `E2E_BASE_URL` (a URL that is not localhost) runs the suite against a deployed site instead, with `E2E_SUPABASE_URL` and `E2E_SUPABASE_PUBLISHABLE_KEY`. A localhost base URL is tested against the local stack too. `e2e/env.ts` reads the local URL and keys from `npx supabase status -o env`; they are not written in the repo, because GitHub's secret scanning rejected a push that held the CLI's well-known local secret key.
- `supabase/config.toml` raises the local anonymous sign-in limit to 300 an hour, so repeated runs are not refused.
- README: a "Fastest" getting-started path (local stack, no Google), the hosted setup, a Tests section, the exact-email Invite trade-off and a link to the follow-ups.

```sh
set -a; . ./.env.local; set +a   # the hosted URL and publishable key
E2E_BASE_URL=https://task-dshbrd.netlify.app \
E2E_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
E2E_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
CI= npx playwright test e2e/auth.spec.ts e2e/a11y.spec.ts e2e/demo-*.spec.ts e2e/board.spec.ts
```

### Decisions and deviations

- **One defect fixed:** the "Move to…" button repeated on every card with the same accessible name. `Menu` takes an optional `triggerLabel`, and the card passes "Move to… <title>", which starts with the visible text.
- **A real touch drag is covered** inside one column (CDP `Input.dispatchTouchEvent` on the drag handle in a touch-enabled context). A cross-column touch drag is not, because the other columns are off screen at 375px; that and the unlabelled live region are in `docs/follow-ups.md`.
- `docs/design-summary.md` gained a row for the forwarded IP and the secret key. Nothing else in it was out of date.
- No dev-only scaffolding ships: the showcase is off in production unless `SHOWCASE=1`, and the repo holds no TODO, `console.log` or "coming soon" text.

### Gotchas

- `CI=true` in the shell turns on retries and refuses to reuse a server on the port. Run with `CI=` to see real flakiness. Port 3000 was held by another dev server here, so runs used `PORT=3100`.
- Each Demo Session spends one anonymous sign-in; a full run starts about eight. Against the hosted project they are cleaned up after 24 hours.
- The pgTAP demo test starts by removing every existing sandbox inside its own transaction, because it counts them and a local database that served Playwright runs holds many. It rolls back.
