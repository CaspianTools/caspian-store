'use client';

import { useEffect, useState } from 'react';
import { useCaspianFirebaseOptional } from '../provider/caspian-store-provider';
import { caspianCallable } from '../services/caspian-callable';

export type PromoPreview =
  | { status: 'none' }
  | { status: 'checking'; code: string }
  | { status: 'valid'; code: string; discount: number }
  | { status: 'invalid'; code: string; reason: 'notFound' | 'belowMinimum' | 'error' };

interface PreviewResponse {
  valid: boolean;
  code: string | null;
  discount: number;
  reason: 'notFound' | 'belowMinimum' | null;
}

/**
 * What `code` takes off `subtotal`, from the `previewPromoCode` callable
 * (v15.5.0). Display only: the checkout callable re-validates and is the one
 * that charges. Re-asks when the subtotal changes (quantity edits).
 */
export function usePromoPreview(code: string | null, subtotal: number): PromoPreview {
  const firebase = useCaspianFirebaseOptional();
  const [preview, setPreview] = useState<PromoPreview>({ status: 'none' });

  useEffect(() => {
    if (!code || !firebase) {
      setPreview({ status: 'none' });
      return;
    }
    let cancelled = false;
    setPreview({ status: 'checking', code });
    caspianCallable<{ code: string; subtotal: number }, PreviewResponse>(firebase.functions, 'previewPromoCode')({
      code,
      subtotal,
    })
      .then(({ data }) => {
        if (cancelled) return;
        setPreview(
          data.valid
            ? { status: 'valid', code: data.code ?? code, discount: data.discount }
            : { status: 'invalid', code, reason: data.reason ?? 'notFound' },
        );
      })
      .catch(() => {
        if (!cancelled) setPreview({ status: 'invalid', code, reason: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [code, subtotal, firebase]);

  return preview;
}
