import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // This site is its own project; don't let Next adopt the repo root (or a
  // lock file further up the disk) as the workspace.
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
  // Test-only: the seeded products have no images.
  images: { unoptimized: true },
};
