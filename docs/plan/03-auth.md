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

Status: **done**. Every Acceptance item was run and observed.

- **Google sign-in locally:** the user signed in with Google on `npm run dev` against the hosted project and landed on the app with their Google display name shown.
- **Google sign-in on Netlify:** the user confirmed the same on https://task-dshbrd.netlify.app/.
- **Signed-out redirect, refresh and sign-out:** a throwaway Playwright script against the production build and the local stack passed 13 checks (see Verified). An unauthenticated request to the deployed home page returns 307 to `/sign-in`.
- **RLS query:** a signed-in User's profile read returns their row through RLS. An unauthenticated REST request to `profiles`, `projects`, `members` and `tasks` on the hosted project returns `42501` permission denied.

The user pushed the three migrations to the hosted project with `npx supabase db push --remote`. The CLI refuses that in an agent run without the user's consent, so the user runs it. The profiles migration backfills a profile for every existing auth user, so the user's pre-existing Google account got one. The hosted project's Google provider, redirect URLs and the Netlify `NEXT_PUBLIC_SUPABASE_*` variables are set.

### Hosted configuration

Set by the user in the dashboards, not in the repo:

- **Supabase project** `uqywbqhvyvncolyfyypx` ("task dashboard", marked production). `npm run dev` uses it through `.env.local`. pgTAP and the auth checks below use the local stack (`npx supabase start`), whose `site_url` is `http://127.0.0.1:3000`.
- **Auth > URL Configuration:** Site URL `https://task-dshbrd.netlify.app/`. Redirect URLs `https://task-dshbrd.netlify.app/**` and `http://localhost:3000/**`. A `redirect_to` outside this list is silently replaced by the Site URL, and the browser then lands on the Site URL with `?code=` and no session. The `http://` variant of the Netlify URL is also rejected.
- **Google provider** enabled in the dashboard with the OAuth client's ID and secret.
- **Netlify** site `https://task-dshbrd.netlify.app/` builds the pushed `main` with no `netlify.toml`. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set in its environment. Netlify installs the Next.js runtime plugin itself at build time.

### What exists

- `lib/supabase/`: `client.ts` (browser), `server.ts` (server, `server-only`), `proxy.ts` (session refresh and redirects), `env.ts` (throws if the two variables are missing).
- `proxy.ts` at the root runs `updateSession` on every path except static assets. Next 16 renamed `middleware.ts` to `proxy.ts`. It refreshes the cookie and redirects early: signed out to `/sign-in?next=<path>`, signed in away from `/sign-in`. Public paths are `/sign-in` and `/auth/callback`. It checks the session with `getClaims()`, which verifies the token's signature locally. That is a UX shortcut, not the authorization boundary: pages and actions call `getUser()`, and RLS enforces access.
- `lib/data/session.ts`: `getUser()` (calls `auth.getUser()`, never `getSession()`), `requireUser()`, `getOwnProfile()`, `signOut()`, `startGoogleSignIn()`, `exchangeCodeForSession()`. This is where Supabase auth calls live; `app/` calls these.
- `lib/data/types.ts`: Row types for the four tables, plus `ProjectRole`, `Status`, `Priority`. Clients are typed with the generated `Database`.
- `lib/safe-next-path.ts` (+ test): only same-origin paths are accepted as the post-sign-in destination.
- `app/sign-in/` (page, action, styles, and `_components/google-sign-in-button.tsx`, which shows a pending state via `useFormStatus` and ignores a second click while the sign-in request is in flight), `app/auth/callback/route.ts`, `app/actions.ts` (sign out). `app/page.tsx` was a placeholder home; task 05 replaced it with `app/(app)/page.tsx`. Task 04 later moved the sign-in button and page onto the design-system `Button`, so `sign-in.css.ts` now holds only the layout and error styles.
- "Try the demo" is a disabled button; task 09 makes it work.
- `lib/request-origin.ts` (+ test): `requestOrigin(headers)` is the origin the browser used, from `x-forwarded-host` and `x-forwarded-proto`. Use it for any redirect built in a Route Handler or action.
- `lib/guard-redirect-query.ts` (+ test) and `components/strip-signed-in-param.tsx`: the Netlify query workaround described in Gotchas.

### Verified

`typecheck`, `lint`, `test` pass and `npm run build` succeeds. A throwaway Playwright script against the production build and the local stack passed 13 checks:

- Signed-out `/` redirects to sign-in and keeps the deep link in `next`.
- A callback with no code goes back to sign-in with an error.
- A signed-in fixture User sees their profile's `display_name`, read through RLS.
- The session survives a refresh, `/sign-in` bounces to `/`, and sign out ends the session.

The fixture User was created with the admin API and signed in by password, because the script cannot do a Google login. Afterwards the user confirmed real Google sign-in locally and on Netlify, and the callback's success branch was run with real PKCE codes (recipe below), so the OAuth redirect and code exchange are covered. No auth tests are committed: those scripts were throwaway, and the unit tests cover only `safeNextPath`, `requestOrigin` and `guardRedirectQuery` (21 tests in total). Task 10's Playwright suite should cover the sign-in redirects and sign-out.

### Testing auth without Google

- **A signed-in session:** create a User with the Auth admin API (`POST <API_URL>/auth/v1/admin/users` with the secret key from `npx supabase status -o env`, `email_confirm: true`, `user_metadata.full_name`). Sign in with `signInWithPassword` through `createServerClient` from `@supabase/ssr` and an in-memory cookie jar, then pass those cookies to Playwright with `context.addCookies`.
- **A real PKCE code:** with the same client, call `signInWithOtp({ email, options: { emailRedirectTo: '<origin>/auth/callback' } })`. Read the magic link from the local mail server (`http://127.0.0.1:54324/api/v1/messages`), fetch it with `redirect: 'manual'`, and take `/auth/callback?code=...` from `Location`. Request that URL with the jar's cookies plus an `auth-next` cookie. The origin's host must match the local Site URL's host (`127.0.0.1`), or GoTrue falls back to the Site URL.
- **Not reproducible locally:** Netlify's own redirect behaviour.

### Gotchas

- A `'use server'` file can export only async functions, so the cookie name is in `app/auth/next-cookie.ts`.
- The post-sign-in destination travels in an `auth-next` cookie, not in the OAuth redirect URL. Supabase matches redirect URLs against an allow-list, and a query string can stop an entry matching.
- `redirectTo` is built from the request's `x-forwarded-host` and `host`, so the same code works locally and on Netlify. Supabase rejects any URL not in the allow-list.
- The Google client ID and secret are not app variables. They live in the Supabase dashboard, so they are removed from `.env.example`. They can also be removed from `.env.local`.
- The Supabase JS client is bundled for the browser, but nothing uses it yet; `createClient` in `lib/supabase/client.ts` is for later tasks.
- `next dev` returns 500 on Node 27.0.0-alpha: Next's dev runtime calls `req.headers.hasOwnProperty(...)`, and that Node version gives `req.headers` a null prototype (`headers.hasOwnProperty is not a function`). Node 22.12 or later, and 26, work. `next start` is not affected. Nodes 20.10 and 22.7 are below the pinned minimum.
- **Netlify copies the request's query onto a redirect whose `Location` has none.** This put the one-time `code` in the address bar after sign-in (`/?code=<code>`): `/auth/callback?code=X` returned a 307 to `/`, and the browser got `/?code=X`. The function's own `Location` was clean (found with a temporary debug header, since removed). It is not reproducible locally, because it is platform behaviour, and Netlify staff confirm it ([opennextjs-netlify#2209](https://github.com/opennextjs/opennextjs-netlify/issues/2209), [support thread](https://answers.netlify.com/t/netlify-keeps-searchparams-when-redirecting-in-my-next-js-app/108590)). Netlify's documented workaround is a dummy query string on the target. `guardRedirectQuery` (`lib/guard-redirect-query.ts`) adds `?signed-in=1` to the callback's success redirect when the target has no query of its own. A target with a query, such as a deep link, is left alone. `StripSignedInParam` (`components/strip-signed-in-param.tsx`, mounted in the root layout) removes the parameter with `history.replaceState` after load, so the address bar ends at a clean URL; `withoutSignedInParam` keeps other parameters and the hash. The same platform behaviour applies to any other redirect from a request with a query to a target without one, such as the proxy's signed-in bounce from `/sign-in?...` to `/`. Wrap such redirects the same way if they matter.
- `request.url` in a Route Handler is the server's own origin, not the visitor's (`localhost` when the request came in on `127.0.0.1`). Build redirects from `requestOrigin(await headers())` in `lib/request-origin.ts`, as the sign-in action and the callback do.
