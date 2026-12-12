import type { PlacedOrder } from "./api";
/**
 * Checkout maths, in ONE place.
 *
 * IMPORTANT: this file only produces the *preview* the customer sees in the
 * cart and checkout. The real, authoritative numbers are recomputed inside
 * the `place_order` database function from live prices, so tampering with
 * the browser (edited localStorage, modified JS) cannot change what a
 * customer pays. The checkout preview uses effective storefront settings.
 */

export const DELIVERY_FEE = 149;
export const TAX_RATE = 0.05;

export type AppliedPromo = {
  code: string;
  discountType: "percent" | "flat";
  discountValue: number;
};

export type Totals = {
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  total: number;
};

export function promoDiscount(
  subtotal: number,
  promo: AppliedPromo | null,
): number {
  if (!promo || subtotal <= 0) return 0;
  const raw =
    promo.discountType === "percent"
      ? (subtotal * promo.discountValue) / 100
      : promo.discountValue;
  return Math.min(Math.round(raw), subtotal);
}

/** Human label for a promo, e.g. "20% off" or "Rs 500 off". */
export function promoLabel(promo: AppliedPromo): string {
  return promo.discountType === "percent"
    ? `${promo.discountValue}% off`
    : `Rs ${promo.discountValue.toLocaleString("en-PK")} off`;
}

/** Online orders pay delivery + tax; POS (walk-in) orders don't. */
export function computeTotals(
  subtotal: number,
  promo: AppliedPromo | null,
  source: "online" | "pos" = "online",
  charges = { deliveryFee: DELIVERY_FEE, taxRate: TAX_RATE },
): Totals {
  const discount = promoDiscount(subtotal, promo);
  const taxable = subtotal - discount;
  const online = source === "online" && subtotal > 0;
  const tax = online ? Math.round(taxable * charges.taxRate) : 0;
  const deliveryFee = online ? charges.deliveryFee : 0;
  return {
    subtotal,
    discount,
    tax,
    deliveryFee,
    total: taxable + tax + deliveryFee,
  };
}

export function formatTaxRate(rate: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "percent",
    maximumFractionDigits: 4,
  }).format(rate);
}

export function hasConfirmedPlacement(placed: PlacedOrder): boolean {
  return (
    typeof placed.orderNumber === "string" &&
    !!placed.orderNumber.trim() &&
    [
      placed.subtotal,
      placed.discount,
      placed.deliveryFee,
      placed.tax,
      placed.total,
    ].every((amount) => Number.isFinite(amount) && amount >= 0)
  );
}
