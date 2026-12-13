import { beforeEach, expect, it, vi } from "vitest";
import type { Product } from "@/lib/types";
import { memoryStorage } from "../support/memory-storage";

const product: Product = {
  id: "qa-pizza",
  slug: "qa-pizza",
  name: "QA Pizza",
  category: "pizza",
  categoryId: "qa-category",
  price: 800,
  rating: 0,
  reviewCount: 0,
  image: "",
  gallery: [],
  short: "",
  description: "",
  ingredients: [],
  nutrition: [],
  badges: [],
  available: true,
};
const cheese = { id: "cheese", name: "Cheese", price: 100 };
const olive = { id: "olive", name: "Olives", price: 50 };

beforeEach(() => {
  vi.resetModules();
  const storage = memoryStorage();
  vi.stubGlobal("window", { localStorage: storage });
  vi.stubGlobal("localStorage", storage);
});

it("merges identical add-on sets independent of order and removes zero-quantity lines", async () => {
  const { useCart, cartCount, cartSubtotal } = await import("@/store/cart");
  const { add, setQty, remove } = useCart.getState();
  add(product, 1, [olive, cheese]);
  add(product, 2, [cheese, olive]);
  add(product);
  const { lines } = useCart.getState();
  expect(lines.map(({ key, qty }) => [key, qty])).toEqual([
    ["qa-pizza::cheese,olive", 3],
    ["qa-pizza::", 1],
  ]);
  expect(cartCount(lines)).toBe(4);
  expect(cartSubtotal(lines)).toBe(3650);
  setQty("qa-pizza::cheese,olive", 0);
  expect(useCart.getState().lines).toHaveLength(1);
  remove("qa-pizza::");
  expect(useCart.getState().lines).toEqual([]);
});

it("drops the old fixture cart and its promo during migration", async () => {
  localStorage.setItem(
    "pindi-cart",
    JSON.stringify({
      version: 1,
      state: { lines: [{ productId: "p1" }], promo: { code: "DEMO" } },
    }),
  );
  const { useCart } = await import("@/store/cart");
  expect(useCart.getState()).toMatchObject({ lines: [], promo: null });
});

it("restores a current cart after a new store instance loads", async () => {
  const instance = await import("@/store/cart");
  instance.useCart.getState().add(product, 2);
  vi.resetModules();
  const { useCart } = await import("@/store/cart");
  expect(useCart.getState().lines).toMatchObject([
    { productId: "qa-pizza", qty: 2 },
  ]);
});
