import { describe, expect, it } from "vitest";
import { computeTotals, promoDiscount } from "@/lib/pricing";

describe("checkout price previews", () => {
  it("rounds discounts and taxes in order", () => {
    expect(
      computeTotals(1399, {
        code: "TEST10",
        discountType: "percent",
        discountValue: 10,
      }),
    ).toEqual({
      subtotal: 1399,
      discount: 140,
      tax: 63,
      deliveryFee: 149,
      total: 1471,
    });
  });

  it("caps a flat discount at the subtotal", () => {
    expect(
      promoDiscount(100, {
        code: "TEST200",
        discountType: "flat",
        discountValue: 200,
      }),
    ).toBe(100);
  });

  it("charges neither tax nor delivery for POS or an empty cart", () => {
    expect(computeTotals(600, null, "pos")).toEqual({
      subtotal: 600,
      discount: 0,
      tax: 0,
      deliveryFee: 0,
      total: 600,
    });
    expect(computeTotals(0, null)).toEqual({
      subtotal: 0,
      discount: 0,
      tax: 0,
      deliveryFee: 0,
      total: 0,
    });
  });
});
