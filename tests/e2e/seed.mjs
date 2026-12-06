#!/usr/bin/env node
/**
 * The made-up shop the browser tests click through: two products in one
 * category, a cash-on-delivery payment method (so checkout never calls
 * Stripe or a Cloud Function), and one shopper. Runs after
 * firebase/seed/seed.mjs, which writes the site settings, languages and
 * shipping methods every new store gets. Emulators only: see run.mjs.
 */
import admin from 'firebase-admin';
import { SHOPPER, PRODUCTS, CATEGORY } from './fixtures.mjs';

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('Seeding needs the emulators: run through `npm run test:e2e`.');
}

admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
const db = admin.firestore();
const now = admin.firestore.Timestamp.now();

await db.doc(`productCategories/${CATEGORY.slug}`).set({
  name: CATEGORY.name,
  slug: CATEGORY.slug,
  isActive: true,
  order: 0,
  createdAt: now,
});

for (const [i, p] of PRODUCTS.entries()) {
  await db.doc(`products/${p.slug}`).set({
    name: p.name,
    slug: p.slug,
    price: p.price,
    description: p.description,
    category: CATEGORY.slug,
    brand: '',
    images: [],
    sizes: ['M'],
    isActive: true,
    // Newest first on the home page and /shop; keep the order stable.
    createdAt: admin.firestore.Timestamp.fromMillis(now.toMillis() - i * 1000),
  });
}

await db.doc('paymentPluginInstalls/cod').set({
  pluginId: 'cod',
  name: 'Cash on delivery',
  enabled: true,
  order: 0,
  config: { instructions: 'Pay the courier when the parcel arrives.' },
  createdAt: now,
});

try {
  await admin.auth().deleteUser(SHOPPER.uid);
} catch {
  // Not there yet.
}
await admin.auth().createUser({
  uid: SHOPPER.uid,
  email: SHOPPER.email,
  password: SHOPPER.password,
  displayName: SHOPPER.name,
  emailVerified: false,
});

console.log(`[e2e seed] ${PRODUCTS.length} products, 1 category, cash on delivery, shopper ${SHOPPER.email}`);
