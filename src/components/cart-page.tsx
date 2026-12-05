'use client';

import { useState } from 'react';
import { usePromoPreview } from '../hooks/use-promo-preview';
import { readAppliedPromo, saveAppliedPromo } from '../utils/applied-promo';
import { isDigitalProduct, type CartItem } from '../types';
import { DigitalDownloadBadge } from './digital-download-badge';
import { useCart } from '../context/cart-context';
import { useScriptSettings } from '../context/script-settings-context';
import { useCaspianImage, useCaspianLink } from '../provider/caspian-store-provider';
import { useFormatCurrency, useT } from '../i18n/locale-context';
import { Button } from '../ui/button';
import { cn } from '../utils/cn';

export interface CartPageProps {
  /** Link factory for product titles + thumbnails. Default: `/product/{id}`. */
  getProductHref?: (productId: string) => string;
  /** Where the "Proceed to checkout" button navigates. Default: `/checkout`. */
  checkoutHref?: string;
  /** Where "Continue Shopping" navigates. Default: `/shop`. */
  continueHref?: string;
  /** Price formatter. Default: the store's `defaultCurrency` in the active locale. */
  formatPrice?: (n: number) => string;
  className?: string;
}

/**
 * Full-page shopping-cart review at `/cart`. Two-column layout: left is a
 * stack of item cards (thumbnail + name + variant + quantity pill + price +
 * remove), right is a sticky order summary with promo-code input and a
 * Proceed-to-checkout CTA. Mount it in your consumer app under `/cart`.
 *
 * The `<CartSheet>` drawer is preserved for quick peeks — clicking the cart
 * icon can still open the drawer; the drawer's "View full cart" link points
 * here.
 */
export function CartPage({
  getProductHref = (id) => `/product/${id}`,
  checkoutHref = '/checkout',
  continueHref = '/shop',
  formatPrice: formatPriceProp,
  className,
}: CartPageProps) {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const Link = useCaspianLink();
  const t = useT();
  const { settings } = useScriptSettings();
  const currencyFormat = useFormatCurrency(settings.defaultCurrency);
  const formatPrice = formatPriceProp ?? ((n: number) => currencyFormat.format(n));

  const [promoInput, setPromoInput] = useState('');
  // Kept for the tab (utils/applied-promo) so it survives the trip to the
  // payment page and back; the server previews what it takes off.
  const [appliedPromo, setAppliedPromo] = useState<string | null>(() => readAppliedPromo());
  const promo = usePromoPreview(appliedPromo, subtotal);
  const discount = promo.status === 'valid' ? promo.discount : 0;
  const allDigital = items.length > 0 && items.every((i) => isDigitalProduct(i.product));

  const applyPromo = (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setAppliedPromo(code);
    saveAppliedPromo(code);
    setPromoInput('');
  };

  const clearPromo = () => {
    setAppliedPromo(null);
    saveAppliedPromo(null);
  };

  const checkoutUrl = appliedPromo
    ? `${checkoutHref}?promo=${encodeURIComponent(appliedPromo)}`
    : checkoutHref;

  if (items.length === 0) {
    return (
      <div
        className={className}
        style={{ maxWidth: 1200, margin: '0 auto', padding: '48px clamp(16px, 4vw, 24px)' }}
      >
        <h1 style={{ fontSize: 'clamp(26px, 6vw, 32px)', fontWeight: 700, margin: 0 }}>{t('cart.page.title')}</h1>
        <div
          style={{
            marginTop: 40,
            padding: 48,
            textAlign: 'center',
            background: '#fff',
            borderRadius: 12,
            border: '1px solid rgba(0,0,0,0.05)',
          }}
        >
          <p style={{ color: '#666', fontSize: 16, margin: '0 0 24px' }}>{t('cart.empty')}</p>
          <Link href={continueHref}>
            <span
              style={{
                display: 'inline-block',
                padding: '12px 28px',
                background: 'var(--caspian-primary, #111)',
                color: 'var(--caspian-primary-foreground, #fff)',
                borderRadius: 'var(--caspian-radius, 8px)',
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              {t('cart.page.continueShopping')}
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn('caspian-has-sticky-cta', className)}
      style={{ maxWidth: 1200, margin: '0 auto', padding: '32px clamp(16px, 4vw, 24px)' }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 'clamp(26px, 6vw, 32px)', fontWeight: 700, margin: 0, letterSpacing: '-0.01em' }}>
          {t('cart.page.title')}
        </h1>
      </header>

      <div
        className="caspian-cart-layout"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 360px',
          gap: 32,
          alignItems: 'start',
        }}
      >
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {items.map((item) => (
            <CartItemCard
              key={`${item.product.id}-${item.selectedSize ?? ''}-${item.selectedColor ?? ''}`}
              item={item}
              getProductHref={getProductHref}
              formatPrice={formatPrice}
              onUpdate={(n) => updateQuantity(item.product.id, n, item.selectedSize, item.selectedColor ?? '')}
              onRemove={() => removeFromCart(item.product.id, item.selectedSize, item.selectedColor ?? '')}
              t={t}
            />
          ))}

          <div style={{ paddingTop: 12 }}>
            <Link href={continueHref}>
              <span style={{ fontSize: 14, color: '#333' }}>
                ← {t('cart.page.continueShopping')}
              </span>
            </Link>
          </div>
        </section>

        <aside className="caspian-cart-summary" style={{ position: 'sticky', top: 24 }}>
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              border: '1px solid rgba(0,0,0,0.05)',
              padding: 'clamp(16px, 4vw, 24px)',
            }}
          >
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 20px' }}>
              {t('cart.page.orderSummary')}
            </h2>

            <div
              style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 12 }}
            >
              <span>{t('cart.subtotal')}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 14,
                color: '#666',
                marginBottom: 20,
              }}
            >
              <span>{t('cart.page.shipping')}</span>
              <span>{allDigital ? t('checkout.digital.noShipping') : t('cart.page.shippingCalculated')}</span>
            </div>
            {promo.status === 'valid' && discount > 0 && (
              <div
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginTop: -8, marginBottom: 20 }}
              >
                <span>{t('cart.page.discount', { code: promo.code })}</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}

            <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 16, marginBottom: 20 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                <span>{t('cart.page.total')}</span>
                <span>{formatPrice(Math.max(0, subtotal - discount))}</span>
              </div>
            </div>

            <form onSubmit={applyPromo} style={{ marginBottom: 20 }}>
              <label
                htmlFor="caspian-cart-promo"
                style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#666',
                  marginBottom: 8,
                }}
              >
                {t('cart.page.promoCode')}
              </label>
              {appliedPromo ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: 'rgba(0,0,0,0.04)',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                >
                  <span>
                    <strong>{appliedPromo}</strong> ·{' '}
                    {promo.status === 'valid'
                      ? t('cart.page.promoSaved', { amount: formatPrice(discount) })
                      : promo.status === 'invalid'
                        ? promo.reason === 'belowMinimum'
                          ? t('cart.page.promoBelowMinimum')
                          : promo.reason === 'error'
                            ? t('cart.page.promoAppliedAtCheckout')
                            : t('cart.page.promoInvalid')
                        : t('cart.page.promoChecking')}
                  </span>
                  <button
                    type="button"
                    onClick={clearPromo}
                    style={{
                      background: 'transparent',
                      border: 0,
                      color: '#555',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              ) : (
                <div className="caspian-stack-mobile" style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="caspian-cart-promo"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    enterKeyHint="done"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder={t('cart.page.promoPlaceholder')}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 44,
                      boxSizing: 'border-box',
                      padding: '10px 12px',
                      border: '1px solid rgba(0,0,0,0.15)',
                      borderRadius: 8,
                      fontSize: 13,
                      outline: 'none',
                      background: '#fafafa',
                    }}
                  />
                  <button
                    type="submit"
                    className="caspian-full-mobile"
                    disabled={!promoInput.trim()}
                    style={{
                      minHeight: 44,
                      padding: '10px 16px',
                      background: 'rgba(0,0,0,0.05)',
                      color: '#111',
                      border: 0,
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      cursor: promoInput.trim() ? 'pointer' : 'not-allowed',
                      opacity: promoInput.trim() ? 1 : 0.5,
                    }}
                  >
                    {t('cart.page.apply')}
                  </button>
                </div>
              )}
            </form>

            <Link href={checkoutUrl}>
              <Button size="lg" style={{ width: '100%' }}>
                {t('cart.page.proceedToCheckout')}
              </Button>
            </Link>

            <p
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: 11,
                color: '#888',
                marginTop: 12,
                marginBottom: 0,
              }}
            >
              <LockIcon /> {t('cart.page.secureCheckout')}
            </p>
          </div>
        </aside>
      </div>

      <div className="caspian-sticky-cta">
        <div className="caspian-sticky-cta__price">
          <strong>{formatPrice(Math.max(0, subtotal - discount))}</strong>
          <span>{discount > 0 ? t('cart.page.total') : t('cart.subtotal')}</span>
        </div>
        <Link href={checkoutUrl} style={{ flex: 1, display: 'flex' }}>
          <Button size="lg" style={{ width: '100%' }}>
            {t('cart.page.proceedToCheckout')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

function CartItemCard({
  item,
  getProductHref,
  formatPrice,
  onUpdate,
  onRemove,
  t,
}: {
  item: CartItem;
  getProductHref: (id: string) => string;
  formatPrice: (n: number) => string;
  onUpdate: (n: number) => void;
  onRemove: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  const Image = useCaspianImage();
  const Link = useCaspianLink();
  const img = item.product.images?.[0];
  const variantLine = [item.selectedColor, item.selectedSize].filter(Boolean).join(' / ');
  // Typed quantity is held locally until blur so the field can be emptied
  // while retyping instead of snapping back to 1 on every keystroke.
  const [qtyDraft, setQtyDraft] = useState<string | null>(null);
  const commitQty = () => {
    if (qtyDraft === null) return;
    const n = parseInt(qtyDraft, 10);
    if (Number.isFinite(n) && n >= 1 && n !== item.quantity) onUpdate(n);
    setQtyDraft(null);
  };

  return (
    <article
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: 'clamp(72px, 20vw, 120px) minmax(0, 1fr)',
        gap: 'clamp(12px, 3vw, 20px)',
        padding: 'clamp(12px, 3vw, 20px)',
        background: '#fff',
        borderRadius: 12,
        border: '1px solid rgba(0,0,0,0.05)',
      }}
    >
      <Link href={getProductHref(item.product.slug ?? item.product.id)}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            background: '#f5f5f5',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          {img ? <Image src={img.url} alt={img.alt || item.product.name} fill /> : null}
        </div>
      </Link>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        <div style={{ paddingRight: 40 }}>
          <Link href={getProductHref(item.product.slug ?? item.product.id)}>
            <h3
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 600,
                color: '#111',
                lineHeight: 1.3,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {item.product.name}
            </h3>
          </Link>
          {variantLine && (
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#888' }}>{variantLine}</p>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            marginTop: 'auto',
          }}
        >
          {isDigitalProduct(item.product) ? (
            <DigitalDownloadBadge />
          ) : (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0 2px',
              border: '1px solid rgba(0,0,0,0.12)',
              borderRadius: 999,
            }}
          >
            <button
              type="button"
              onClick={() => onUpdate(Math.max(1, item.quantity - 1))}
              aria-label={t('cart.page.decreaseQty')}
              style={qtyBtnStyle}
            >
              −
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={qtyDraft ?? item.quantity}
              onChange={(e) => setQtyDraft(e.target.value)}
              onBlur={commitQty}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              aria-label={t('cart.page.quantity')}
              style={qtyInputStyle}
            />
            <button
              type="button"
              onClick={() => onUpdate(item.quantity + 1)}
              aria-label={t('cart.page.increaseQty')}
              style={qtyBtnStyle}
            >
              +
            </button>
          </div>
          )}
          <div style={{ fontSize: 18, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {formatPrice(item.product.price * item.quantity)}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onRemove}
        aria-label={t('cart.remove')}
        style={{
          position: 'absolute',
          top: 4,
          right: 4,
          width: 44,
          height: 44,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 0,
          borderRadius: 8,
          color: '#888',
          fontSize: 22,
          lineHeight: 1,
          cursor: 'pointer',
        }}
      >
        ×
      </button>
    </article>
  );
}

const qtyInputStyle: React.CSSProperties = {
  width: 40,
  height: 44,
  textAlign: 'center',
  fontSize: 14,
  border: 0,
  background: 'transparent',
  outline: 'none',
  padding: 0,
  MozAppearance: 'textfield',
  color: 'inherit',
};

const qtyBtnStyle: React.CSSProperties = {
  width: 44,
  height: 44,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'transparent',
  border: 0,
  borderRadius: 999,
  fontSize: 18,
  cursor: 'pointer',
  color: '#333',
  padding: 0,
};

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <rect x="2.5" y="5" width="7" height="5.5" rx="1" stroke="currentColor" strokeWidth="1" />
      <path
        d="M4 5V3.5a2 2 0 0 1 4 0V5"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}
