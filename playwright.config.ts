import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests: the storefront, as a shopper sees it, clicked through in a
 * real browser. Run with `npm run test:e2e` (after `npm run test:e2e:setup`),
 * which starts the Auth and Firestore emulators, seeds them with a made-up
 * shop, products and shopper (tests/e2e/seed.mjs) and then calls
 * `playwright test`. Nothing here can reach a real Firebase project: the site
 * is wired to a `demo-` project on the local emulators (tests/e2e/site/app/
 * emulators.ts), and every request to a Google API host fails the test.
 *
 * The site under test is tests/e2e/site, a minimal Next.js consumer that
 * installs the packed library. Playwright starts it on its own port and never
 * reuses a running server, which might be a developer's site pointed at a
 * live project.
 */
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('Run the browser tests through `npm run test:e2e`: they need the emulators.');
}

const PORT = 9112;

/**
 * The site has no server-side secrets, but a developer's shell might: blank
 * anything that could point a process at a real project or payment account.
 */
const BLANKED_KEYS = [
  'GOOGLE_APPLICATION_CREDENTIALS',
  'FIREBASE_WEBAPP_CONFIG',
  'FIREBASE_CONFIG',
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'CASPIAN_EMAIL_SENDGRID_API_KEY',
  'CASPIAN_EMAIL_BREVO_API_KEY',
];

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  // The first compile of a page by the dev server can take most of a minute.
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx next dev -H 127.0.0.1 -p ${PORT}`,
    cwd: 'tests/e2e/site',
    url: `http://127.0.0.1:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      ...Object.fromEntries(BLANKED_KEYS.map((key) => [key, ''])),
      NEXT_PUBLIC_E2E_PROJECT_ID: process.env.GCLOUD_PROJECT ?? 'demo-caspian-e2e',
      NEXT_PUBLIC_E2E_AUTH_EMULATOR: process.env.FIREBASE_AUTH_EMULATOR_HOST,
      NEXT_PUBLIC_E2E_FIRESTORE_EMULATOR: process.env.FIRESTORE_EMULATOR_HOST,
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
});
