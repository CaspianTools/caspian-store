/**
 * The promo code a shopper applied, kept for the browser tab (v15.5.0) so it
 * survives the round trip to the payment page: Stripe's "back" link returns
 * to /checkout without the `?promo=` the cart added, which used to drop the
 * code and charge full price on the second attempt. Cleared on a placed order
 * and when the shopper removes it. Storage can be unavailable (private mode,
 * blocked site data); every call fails soft.
 */
const KEY = 'caspian:appliedPromo';

export function readAppliedPromo(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const v = window.sessionStorage.getItem(KEY);
    return v && v.trim() ? v.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export function saveAppliedPromo(code: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (code) window.sessionStorage.setItem(KEY, code.trim().toUpperCase());
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the code still applies on this page */
  }
}
