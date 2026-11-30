import { DatabaseSync } from 'node:sqlite';
import type { PromoValidationResult, ShippingMethod } from '../shared/types.ts';

export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const STANDARD_SHIPPING_CENTS = 1200;
export const EXPRESS_SHIPPING_CENTS = 2400;
export const TAX_RATE = 0.08;

export function calculateShippingCents(
  subtotalAfterDiscountCents: number,
  method: ShippingMethod,
): number {
  if (method === 'express') {
    return EXPRESS_SHIPPING_CENTS;
  }
  return subtotalAfterDiscountCents >= FREE_SHIPPING_THRESHOLD_CENTS
    ? 0
    : STANDARD_SHIPPING_CENTS;
}

export function validatePromoCode(
  db: DatabaseSync,
  rawCode: string | undefined,
  subtotalCents: number,
): PromoValidationResult {
  const code = (rawCode ?? '').trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: '',
      description: '',
      discountCents: 0,
      message: 'Enter a promo code to apply.',
    };
  }

  const row = db
    .prepare(
      `SELECT code, description, discount_type, discount_value, min_subtotal_cents, active
       FROM promo_codes WHERE code = ?`,
    )
    .get(code) as
    | {
        code: string;
        description: string;
        discount_type: 'percent' | 'fixed';
        discount_value: number;
        min_subtotal_cents: number;
        active: number;
      }
    | undefined;

  if (!row || !row.active) {
    return {
      valid: false,
      code,
      description: '',
      discountCents: 0,
      message: `Promo code "${code}" is not recognized.`,
    };
  }

  if (subtotalCents < row.min_subtotal_cents) {
    const needed = ((row.min_subtotal_cents - subtotalCents) / 100).toFixed(0);
    return {
      valid: false,
      code,
      description: row.description,
      discountCents: 0,
      message: `Add $${needed} more to qualify for ${row.code} (${row.description}).`,
    };
  }

  const discountCents =
    row.discount_type === 'percent'
      ? Math.round((subtotalCents * row.discount_value) / 100)
      : Math.min(subtotalCents, row.discount_value);

  return {
    valid: true,
    code: row.code,
    description: row.description,
    discountCents,
    message: `${row.code} applied — ${row.description}.`,
  };
}

export function calculateTaxCents(taxableAmountCents: number): number {
  return Math.round(Math.max(0, taxableAmountCents) * TAX_RATE);
}
