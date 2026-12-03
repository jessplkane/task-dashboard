import { execFileSync } from 'node:child_process';

// Where the e2e tests find Supabase.
//
// Against the local stack (the default, and any base URL on localhost) the values come from
// `npx supabase status -o env`, which needs the stack running (`npx supabase start`) and
// `docker` on PATH. The keys are not written down here: they are the CLI's well-known local
// ones, but GitHub's secret scanning cannot tell that.
//
// Against a deployed URL (E2E_BASE_URL) the tests drive the browser and also call the project's
// REST API with the visitor's own token, to prove the database rejects hand-crafted requests.
// For that they need the project's URL and publishable key, which are public values.
//
// Each value can be set directly (E2E_SUPABASE_URL, E2E_SUPABASE_PUBLISHABLE_KEY,
// E2E_SUPABASE_SECRET_KEY), which skips the lookup. A lookup puts its results in `process.env`,
// so the Playwright worker processes inherit them and do not repeat it.

const base = process.env.E2E_BASE_URL;
const deployed = base && !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]?/.test(base) ? base : undefined;

const LOCAL_KEYS = {
  E2E_SUPABASE_URL: 'API_URL',
  E2E_SUPABASE_PUBLISHABLE_KEY: 'PUBLISHABLE_KEY',
  E2E_SUPABASE_SECRET_KEY: 'SECRET_KEY',
} as const;

function readLocalStack(): Record<string, string> {
  let output: string;
  try {
    output = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      // Docker Desktop does not put `docker` on PATH on macOS, and the Supabase CLI needs it.
      env: {
        ...process.env,
        PATH: `${process.env.PATH}:/Applications/Docker.app/Contents/Resources/bin`,
      },
    });
  } catch {
    throw new Error(
      'Could not read the local Supabase stack. Run `npx supabase start` first, with `docker` on PATH, ' +
        'or set E2E_SUPABASE_URL, E2E_SUPABASE_PUBLISHABLE_KEY and E2E_SUPABASE_SECRET_KEY.',
    );
  }
  const values: Record<string, string> = {};
  for (const line of output.split('\n')) {
    const match = /^([A-Z_]+)="(.*)"$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  return values;
}

if (!deployed && Object.keys(LOCAL_KEYS).some((name) => !process.env[name])) {
  const local = readLocalStack();
  for (const [name, key] of Object.entries(LOCAL_KEYS)) {
    process.env[name] ??= local[key];
  }
}

export const SUPABASE_URL = process.env.E2E_SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY = process.env.E2E_SUPABASE_PUBLISHABLE_KEY;
export const SUPABASE_SECRET_KEY = process.env.E2E_SUPABASE_SECRET_KEY;

export function requireSupabase(): { url: string; publishableKey: string } {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      'With E2E_BASE_URL set, also set E2E_SUPABASE_URL and E2E_SUPABASE_PUBLISHABLE_KEY.',
    );
  }
  return { url: SUPABASE_URL, publishableKey: SUPABASE_PUBLISHABLE_KEY };
}
