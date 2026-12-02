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

_Not started._
