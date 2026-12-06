// Made-up data shared by the seed (tests/e2e/seed.mjs) and the tests. None of
// it is a real person, account or product; it only ever exists in the
// emulators.
export const SHOPPER = {
  uid: 'e2eshopper000000000000000001',
  email: 'sample.shopper@example.test',
  password: 'sample-shopper-password-1',
  name: 'Sample Shopper',
};

export const CATEGORY = { slug: 'sample-goods', name: 'Sample Goods' };

export const PRODUCTS = [
  {
    slug: 'sample-linen-shirt',
    name: 'Sample Linen Shirt',
    price: 42,
    description: 'A made-up shirt for the browser tests.',
  },
  {
    slug: 'sample-canvas-tote',
    name: 'Sample Canvas Tote',
    price: 18,
    description: 'A made-up tote bag for the browser tests.',
  },
];
