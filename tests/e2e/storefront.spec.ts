import { test, expect, addToCartFromProductPage } from './helpers';
import { PRODUCTS } from './fixtures.mjs';

const [shirt, tote] = PRODUCTS;

test('the home page shows the shop and its products', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Shop now' }).first()).toBeVisible();
  await expect(page.getByText(shirt.name).first()).toBeVisible();
  await expect(page.getByText(tote.name).first()).toBeVisible();
});

test('a product page shows the product and its price', async ({ page }) => {
  await page.goto(`/product/${shirt.slug}`);
  await expect(page.getByRole('heading', { name: shirt.name, level: 1 })).toBeVisible();
  await expect(page.getByText(`$${shirt.price}`).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true }).first()).toBeVisible();
});

test('a product added to the cart is in the cart', async ({ page }) => {
  await addToCartFromProductPage(page, shirt.slug, shirt.name);
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your Shopping Bag' })).toBeVisible();
  await expect(page.getByRole('link', { name: shirt.name }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Proceed to Checkout' })).toBeVisible();
});
