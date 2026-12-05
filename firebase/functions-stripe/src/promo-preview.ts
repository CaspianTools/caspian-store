import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { computeDiscount } from './stripe-checkout';
import { storeCol } from './store-names';

export interface PreviewPromoCodeRequest {
  code: string;
  /** The cart subtotal the shopper sees; only used to size the preview. */
  subtotal: number;
}

export interface PreviewPromoCodeResponse {
  valid: boolean;
  /** Normalised code when valid. */
  code: string | null;
  /** Discount on `subtotal`, in store currency. 0 when not valid. */
  discount: number;
  /** Why it does not apply: unknown / inactive code, or the order is below its minimum. */
  reason: 'notFound' | 'belowMinimum' | null;
}

/**
 * Lets the cart and checkout show what a promo code takes off before payment
 * (v15.5.0). Shoppers cannot read `promoCodes` (the rules keep the list
 * private), so the cart used to show only "applied at checkout". Same rule as
 * createStripeCheckoutSession's computeDiscount; that callable stays the
 * authority and re-validates against re-priced items at checkout.
 *
 * Answers one exact code at a time and never lists codes, so it reveals no
 * more than trying the code at checkout would.
 */
export const previewPromoCode = onCall({ cors: true }, async (request) => {
  const { code, subtotal } = (request.data ?? {}) as Partial<PreviewPromoCodeRequest>;
  const normalised = typeof code === 'string' ? code.trim().toUpperCase() : '';
  if (!normalised || normalised.length > 64) {
    throw new HttpsError('invalid-argument', 'Enter a promo code.');
  }
  const amount = typeof subtotal === 'number' && Number.isFinite(subtotal) && subtotal > 0 ? subtotal : 0;

  const snap = await getFirestore()
    .collection(storeCol('promoCodes'))
    .where('code', '==', normalised)
    .where('isActive', '==', true)
    .limit(1)
    .get();
  if (snap.empty) {
    const none: PreviewPromoCodeResponse = { valid: false, code: null, discount: 0, reason: 'notFound' };
    return none;
  }
  const promo = snap.docs[0].data();
  if (promo.minOrderAmount && amount < promo.minOrderAmount) {
    const below: PreviewPromoCodeResponse = { valid: false, code: null, discount: 0, reason: 'belowMinimum' };
    return below;
  }
  const result: PreviewPromoCodeResponse = {
    valid: true,
    code: String(promo.code ?? normalised),
    discount: Math.round(computeDiscount(amount, promo) * 100) / 100,
    reason: null,
  };
  return result;
});
