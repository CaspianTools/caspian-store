import type { Page } from '@playwright/test';
import { test, expect, addToCartFromProductPage } from './helpers';
import { PRODUCTS } from './fixtures.mjs';

const [, tote] = PRODUCTS;

/**
 * A guest fills in checkout until "Continue to payment" is ready. The shop's
 * only payment method is cash on delivery, so placing the order takes no
 * money and calls neither Stripe nor a Cloud Function: it writes an on-hold
 * order to the emulator and shows the confirmation.
 */
async function fillCheckout(page: Page, { phone, notes }: { phone: string; notes: string }) {
  await addToCartFromProductPage(page, tote.slug, tote.name);
  await page.goto('/checkout');
  await expect(page.getByRole('heading', { name: 'Shipping Information' })).toBeVisible();

  await page.locator('#caspian-checkout-email').fill('guest.shopper@example.test');
  await page.locator('#caspian-checkout-first-name').fill('Guest');
  await page.locator('#caspian-checkout-address').fill('1 Sample Street');
  await page.locator('#caspian-checkout-city').fill('Sampletown');
  await page.locator('#caspian-checkout-country').selectOption('US');
  await page.locator('#caspian-checkout-postal-code').fill('10001');
  if (phone) await page.getByLabel('Phone').fill(phone);
  if (notes) await page.getByLabel('Order notes (optional)').fill(notes);
  await expect(page.getByRole('radio', { name: /Standard shipping/ })).toBeChecked();

  const pay = page.getByRole('button', { name: 'Continue to payment' });
  await expect(pay).toBeEnabled();
  return pay;
}

test('a guest reaches the payment step and places a cash-on-delivery order', async ({ page }) => {
  const pay = await fillCheckout(page, { phone: '555 0100', notes: 'Leave it at the door.' });
  await pay.click();

  await expect(page).toHaveURL(/\/orders\/success\?session_id=/);
  await expect(page.getByText('Thank you for your order!')).toBeVisible();
});

/**
 * Known bug, kept visible: with Phone or Order notes left blank, the checkout
 * page sends `undefined` for them and Firestore refuses the cash-on-delivery
 * (and bank-transfer, cheque) order. `test.fail` makes this pass while the
 * bug is there; once it is fixed the test "unexpectedly passes" and fails the
 * run, and the `test.fail` line comes out.
 * https://github.com/CaspianTools/caspian-store/issues/184
 */
test('a guest who leaves phone and notes blank can place an order', async ({ page }) => {
  test.fail(true, 'Optional checkout fields are sent as undefined to addDoc');
  const pay = await fillCheckout(page, { phone: '', notes: '' });
  await pay.click();

  await expect(page).toHaveURL(/\/orders\/success\?session_id=/, { timeout: 15_000 });
});
