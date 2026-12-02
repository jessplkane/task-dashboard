# 03: Google sign-in and sessions

## Goal

A User can sign in with Google, stay signed in across requests, and sign out. Unauthenticated visitors can't reach app routes.

## Depends on

01, 02 (the profile trigger and RLS are in place).

## User-only prerequisites

Use the `wizard` skill to walk the user through these:

- A hosted Supabase project, with its URL and publishable key put in `.env.local` and the Netlify environment.
- A Google Cloud OAuth client, with the Supabase callback URL as an authorised redirect and the Google provider enabled in the Supabase dashboard.
- Redirect URLs for `http://localhost:3000` and the Netlify URL added in Supabase's Auth settings.

## Scope

- Supabase clients for server and browser using `@supabase/ssr` with cookie sessions. Check the Next 16 docs for the current request-interception convention (it has changed from `middleware.ts`) and use it to refresh sessions.
- Authorise on the server with `getUser()`, never on an unverified session read.
- A sign-in page with a Google button and a "Try the demo" placeholder that task 09 completes. An OAuth callback route. Sign-out.
- Redirect unauthenticated visitors from app routes to sign-in, and signed-in visitors away from sign-in.
- Typed data-layer entry point that later tasks build on: the Supabase client typed with the generated database types.

## Out of scope

Magic link and email-and-password (dropped in the design). Anonymous sign-in (task 09).

## Acceptance

- Signing in with Google locally lands on the app and creates a profile row with the right display name.
- A signed-out request to an app route redirects to sign-in. The session survives a refresh and sign-out ends it.
- An RLS-protected query returns data for a signed-in User and nothing for a signed-out one.
- Sign-in works on the Netlify deploy.

## Handoff

Status: **in-progress**. The code is done and the session flow is verified against the local Supabase stack. Google sign-in works locally against the hosted project (the user signed in and landed on the app), but it showed the display name as "unknown": the hosted project has no schema yet, so no profile row can exist. Remaining:

1. Push the schema to the hosted project: `npx supabase db push --remote`. The CLI refuses to do this in an agent run without the user's consent (`HostedMutationConsentRequiredError`), so the user runs it, or confirms it for the agent. A dry run lists exactly the three migrations. The profiles migration backfills a profile for every existing auth user, so users who signed in before the push get one.
2. Add `http://localhost:3000/**` and `https://task-dshbrd.netlify.app/**` to Auth > URL Configuration > Redirect URLs, and set the Site URL to the Netlify URL (Google is already enabled on the hosted project).
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Netlify environment, then redeploy from the pushed commit.
4. Confirm after step 1 that the home page shows the Google display name, then run the Acceptance checks on Netlify and set the task to `done`.

### What exists

- `lib/supabase/`: `client.ts` (browser), `server.ts` (server, `server-only`), `proxy.ts` (session refresh and redirects), `env.ts` (throws if the two variables are missing).
- `proxy.ts` at the root runs `updateSession` on every path except static assets. Next 16 renamed `middleware.ts` to `proxy.ts`. It refreshes the cookie and redirects early: signed out to `/sign-in?next=<path>`, signed in away from `/sign-in`. Public paths are `/sign-in` and `/auth/callback`.
- `lib/data/session.ts`: `getUser()` (calls `auth.getUser()`, never `getSession()`), `requireUser()`, `getOwnProfile()`, `signOut()`, `startGoogleSignIn()`, `exchangeCodeForSession()`. This is where Supabase auth calls live; `app/` calls these.
- `lib/data/types.ts`: Row types for the four tables, plus `ProjectRole`, `Status`, `Priority`. Clients are typed with the generated `Database`.
- `lib/safe-next-path.ts` (+ test): only same-origin paths are accepted as the post-sign-in destination.
- `app/sign-in/` (page, action, styles), `app/auth/callback/route.ts`, `app/actions.ts` (sign out). `app/page.tsx` is a placeholder home that shows the profile's display name and a sign-out button; task 05 replaces it.
- "Try the demo" is a disabled button; task 09 makes it work.

### Verified

`typecheck`, `lint`, `test` pass and `npm run build` succeeds. A throwaway Playwright script against the production build and the local stack passed 13 checks:

- Signed-out `/` redirects to sign-in and keeps the deep link in `next`.
- A callback with no code goes back to sign-in with an error.
- A signed-in fixture User sees their profile's `display_name`, read through RLS.
- The session survives a refresh, `/sign-in` bounces to `/`, and sign out ends the session.

The fixture User was created with the admin API and signed in by password, because the script cannot do a Google login. The OAuth redirect and callback exchange are therefore untested.

### Gotchas

- A `'use server'` file can export only async functions, so the cookie name is in `app/auth/next-cookie.ts`.
- The post-sign-in destination travels in an `auth-next` cookie, not in the OAuth redirect URL. Supabase matches redirect URLs against an allow-list, and a query string can stop an entry matching.
- `redirectTo` is built from the request's `x-forwarded-host` and `host`, so the same code works locally and on Netlify. Supabase rejects any URL not in the allow-list.
- The Google client ID and secret are not app variables. They live in the Supabase dashboard, so they are removed from `.env.example`. They can also be removed from `.env.local`.
- The Supabase JS client is bundled for the browser, but nothing uses it yet; `createClient` in `lib/supabase/client.ts` is for later tasks.
- `next dev` returns 500 on Node 27.0.0-alpha: Next's dev runtime calls `req.headers.hasOwnProperty(...)`, and that Node version gives `req.headers` a null prototype (`headers.hasOwnProperty is not a function`). Node 22.12 or later, and 26, work. `next start` is not affected. Nodes 20.10 and 22.7 are below the pinned minimum.
