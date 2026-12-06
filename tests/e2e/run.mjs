#!/usr/bin/env node
/**
 * The browser tests, against a made-up shop in the emulators, never a real
 * project. Run by `npm run test:e2e` inside `firebase emulators:exec`, which
 * sets FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST. Arguments are
 * passed on to `playwright test` (e.g. `npm run test:e2e -- --headed cart`
 * does not work through emulators:exec, so set E2E_ARGS="--headed cart").
 */
import { spawnSync } from 'node:child_process';

for (const name of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
  if (!process.env[name]) {
    console.error(`${name} is not set: run the browser tests through \`npm run test:e2e\`.`);
    process.exit(1);
  }
}
const isLocal = (hostPort) => /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(hostPort);
if (!isLocal(process.env.FIRESTORE_EMULATOR_HOST) || !isLocal(process.env.FIREBASE_AUTH_EMULATOR_HOST)) {
  console.error('The emulator hosts must be local; refusing to seed anything else.');
  process.exit(1);
}
// A service-account file in the shell must not be picked up by the seed.
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
process.env.GCLOUD_PROJECT ??= 'demo-caspian-e2e';
if (!process.env.GCLOUD_PROJECT.startsWith('demo-')) {
  console.error('The browser tests only run against a demo- project.');
  process.exit(1);
}

const run = (cmd) => {
  const r = spawnSync(cmd, { stdio: 'inherit', shell: true, env: process.env });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

run(`node firebase/seed/seed.mjs --project ${process.env.GCLOUD_PROJECT}`);
run('node tests/e2e/seed.mjs');
run(`npx playwright test ${process.env.E2E_ARGS ?? ''}`);
