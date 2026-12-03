import { defineConfig, devices } from '@playwright/test';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_URL } from './e2e/env';

const port = Number(process.env.PORT ?? 3000);
// Set E2E_BASE_URL to run the suite against a deployed site instead of a local production build.
// See README, "Tests".
const deployedUrl = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  // A Server Action and its re-render take longer than the default 5s when four workers share one server.
  expect: { timeout: 10_000 },
  use: { baseURL: deployedUrl ?? `http://localhost:${port}`, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Test the production build, which is what Netlify serves, against the local Supabase stack
  // (`npx supabase start`). NEXT_PUBLIC_* values are inlined at build time, so they are set here
  // for the build as well as the server.
  webServer: deployedUrl
    ? undefined
    : {
        command: 'npm run build && npm run start',
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          // Turns on the design-system showcase route for build and server (see lib/showcase.ts).
          SHOWCASE: '1',
          NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL ?? '',
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: SUPABASE_PUBLISHABLE_KEY ?? '',
          SUPABASE_SECRET_KEY: SUPABASE_SECRET_KEY ?? '',
        },
      },
});
