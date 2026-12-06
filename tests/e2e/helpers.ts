import { test as base, expect, type Page } from '@playwright/test';

/**
 * Every test runs with the live Firebase and payment hosts cut off. The site
 * is wired to the emulators, so a request to one of these means something
 * escaped them: the request is aborted and the test fails, naming the URL.
 */
const LIVE_HOSTS = new RegExp(
  '^https://([a-z0-9-]+\\.)*(' +
    [
      'identitytoolkit\\.googleapis\\.com',
      'securetoken\\.googleapis\\.com',
      'firestore\\.googleapis\\.com',
      'firebasestorage\\.googleapis\\.com',
      'firebaseinstallations\\.googleapis\\.com',
      'cloudfunctions\\.net',
      'run\\.app',
      'firebaseapp\\.com',
      'stripe\\.com',
      'stripe\\.network',
    ].join('|') +
    ')/',
);

/** Web fonts are not the store's data: dropped so a run never waits on them. */
const FONT_HOSTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

export const test = base.extend<{ liveRequests: string[] }>({
  liveRequests: [
    async ({ page }, use) => {
      const seen: string[] = [];
      await page.route(FONT_HOSTS, (route) => route.abort());
      await page.route(LIVE_HOSTS, (route) => {
        seen.push(route.request().url());
        return route.abort();
      });
      await use(seen);
      expect(seen, 'requests that tried to leave the emulators').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** The PDP's main "Add to cart" button (a sticky copy exists on narrow screens). */
export async function addToCartFromProductPage(page: Page, slug: string, name: string) {
  await page.goto(`/product/${slug}`);
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click();
  await expect(page.getByText('Added to cart').first()).toBeVisible();
}

/** The sign-in form's own submit button (the header has a "Sign in" link too). */
export const signInButton = (page: Page) =>
  page.locator('form').getByRole('button', { name: 'Sign in', exact: true });
