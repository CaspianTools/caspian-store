import { test, expect, signInButton } from './helpers';
import { SHOPPER } from './fixtures.mjs';

test('the sign-in page renders', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(signInButton(page)).toBeVisible();
});

test('a shopper signs in with the right password', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(SHOPPER.email);
  await page.getByLabel('Password').fill(SHOPPER.password);
  await signInButton(page).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(SHOPPER.email).first()).toBeVisible();
});

test('a wrong password is refused', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(SHOPPER.email);
  await page.getByLabel('Password').fill('not-the-right-password');
  await signInButton(page).click();
  await expect(page.getByText('Sign-in failed')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
