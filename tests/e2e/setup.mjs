#!/usr/bin/env node
/**
 * Prepares the browser tests' site: builds the library, packs it exactly as a
 * release would, and installs that tarball into tests/e2e/site next to its own
 * Next.js, React and Firebase. Installing the tarball (not a link to the repo)
 * keeps one copy of React, the way a consumer site has it.
 *
 *   npm run test:e2e:setup   # once, and again after changing src/
 *   npm run test:e2e
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const site = join(root, 'tests', 'e2e', 'site');
const packDir = join(site, '.pack');

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });

run('npm run build', root);
rmSync(packDir, { recursive: true, force: true });
mkdirSync(packDir, { recursive: true });
run(`npm pack --ignore-scripts --pack-destination "${packDir}"`, root);
const [tgz] = readdirSync(packDir).filter((f) => f.endsWith('.tgz'));
renameSync(join(packDir, tgz), join(packDir, 'caspian-store.tgz'));
// The tarball's name never changes, so drop the installed copy to make npm
// take the new one.
rmSync(join(site, 'node_modules', '@caspian-explorer'), { recursive: true, force: true });
run('npm install --no-audit --no-fund --no-package-lock', site);
