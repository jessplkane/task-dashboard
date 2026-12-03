# Demo Session: an anonymous sandbox, four personas, and a secret key for one call

"Try the demo" signs a visitor in anonymously with Supabase and calls a database function that seeds a private Project in the role they chose. Four fixed persona Users, real `auth.users` rows nobody can sign in as, fill the Project, so the Invite flow has someone to find. We chose this over shared demo accounts, where visitors would trash each other's data and a reset job would be needed, and over a magic link, which Supabase's built-in email sender limits to 2 emails an hour for the whole project.

Two decisions here are easy to undo by accident:

- **Persona-only Invite is enforced in `invite_member`, not in the UI.** In a Demo Session (the token's `is_anonymous` claim) the email lookup joins the personas table, so a real User's address returns the same "no such user" error as an unknown one. A visitor cannot use Invite to find out which addresses have accounts, whatever the client sends.
- **A server-only `SUPABASE_SECRET_KEY` exists for one call.** Anonymous sign-ins are limited to 30 an hour per IP, and behind Netlify every visitor has the server's IP. Supabase honours `Sb-Forwarded-For` only on a request made with a secret API key, which bypasses RLS. So `lib/supabase/forwarded.ts` builds a client with that key for the anonymous sign-in and nothing else; every read and write goes through the publishable-key client and RLS. The visitor's IP comes from Netlify's `x-nf-client-connection-ip`, never `x-forwarded-for`, which the client controls and which would let a visitor dodge the limit.

## Consequences

The secret key must never be used for data access or exposed to the browser. Sandboxes are deleted by an hourly `pg_cron` job after 24 hours, which assumes `pg_cron` is available on the hosted project. Anyone can start an anonymous sign-in, an accepted risk bounded by the per-IP limit and the cleanup.
