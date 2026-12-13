import { expect, staffSession, test, user } from "../../support/browser";

const placed = {
  order_number: "PC-QA-001",
  subtotal: 800,
  discount: 0,
  delivery_fee: 225,
  tax: 45,
  total: 1070,
};

test("checkout retries a lost response with the original key and keeps the cart until confirmation", async ({
  page,
  backend,
}) => {
  const attempts: string[] = [];
  backend.set("POST /rest/v1/rpc/place_order", (route) => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({
      p_source: "online",
      p_payment: "cod",
      p_items: [{ qty: 1 }],
    });
    attempts.push(input.p_retry_key);
    return attempts.length === 1
      ? { status: 503, json: { message: "Fixture connection lost" } }
      : { json: [placed] };
  });
  await page.goto("/menu");
  await page
    .getByRole("button", { name: "Quick add QA Pizza to cart" })
    .click();
  await page.getByRole("link", { name: "Cart, 1 items" }).click();
  await expect(
    page.getByText("QA Pizza", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/checkout");
  await page.getByLabel("Full Name").fill("QA Customer");
  await page.getByLabel("Phone Number").fill("03000000000");
  await page
    .getByRole("textbox", { name: "New Address" })
    .fill("QA Address, Test City");
  const place = page.getByRole("button", { name: "Place Order" });
  await place.click();
  await expect.poll(() => attempts.length).toBe(1);
  await expect(place).toBeEnabled();
  await expect(page.getByLabel("Full Name")).toHaveValue("QA Customer");
  await place.click();
  await expect(page).toHaveURL(/\/order-success/);
  await expect(page.getByText(/1,070/, { exact: false })).toBeVisible();
  await expect(
    page.getByText(placed.order_number, { exact: true }).first(),
  ).toBeVisible();
  expect(attempts[0]).toMatch(/^[0-9a-f-]{36}$/i);
  expect(attempts).toEqual([attempts[0], attempts[0]]);
  await page.goto("/cart");
  await expect(page.getByText(/cart is empty/i).first()).toBeVisible();
});

test("guest tracking and receipt prompt for proof and keep it out of the URL", async ({
  page,
  backend,
}) => {
  const phone = "03000000000";
  let calls = 0;
  backend.set("POST /rest/v1/rpc/track_order", (route) => {
    const input = route.request().postDataJSON();
    calls++;
    expect(input.p_order_number).toBe(placed.order_number);
    return {
      json:
        input.p_phone === phone
          ? {
              ...placed,
              customer_name: "Guest",
              status: "delivered",
              source: "online",
              payment: "cod",
              placed_at: "2026-01-05T12:00:00Z",
              order_items: [{ name: "QA Pizza", qty: 1, price: 800 }],
            }
          : null,
    };
  });
  await page.goto(`/track?orderId=${placed.order_number}`);
  await expect(page.getByLabel("Phone number")).toBeVisible();
  expect(calls).toBe(0);
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "Track order" }).click();
  await page.getByRole("link", { name: "View receipt" }).click();
  await expect(page.getByLabel("Phone number")).toBeVisible();
  expect(calls).toBe(1);
  await page.getByLabel("Phone number").fill("03000000001");
  await page.getByRole("button", { name: "View receipt" }).click();
  await expect(page.getByText(/couldn’t find a receipt/i)).toBeVisible();
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "View receipt" }).click();
  await expect(page.getByText("QA Pizza", { exact: true })).toBeVisible();
  expect(calls).toBe(3);
  expect(page.url()).not.toContain(phone);
  await expect(page.locator("main")).not.toContainText(phone);
});

test("manager can record a POS sale and open the kitchen queue", async ({
  page,
  backend,
}) => {
  staffSession(backend, "manager");
  backend.set("POST /rest/v1/rpc/place_order", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      p_source: "pos",
      p_payment: "cod",
      p_manual_discount_percent: 0,
    });
    return { json: [{ ...placed, delivery_fee: 0, tax: 0, total: 800 }] };
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await page.goto("/admin/pos");
  await page.getByRole("button", { name: /QA Pizza/ }).click();
  await page.getByRole("button", { name: "Record sale" }).click();
  await expect(page.getByRole("dialog")).toContainText(placed.order_number);
  await page.goto("/admin/kitchen");
  await expect(
    page.getByText("No orders in the kitchen", { exact: true }),
  ).toBeVisible();
  await page.goto("/admin/reports");
  await expect(
    page.getByRole("heading", { name: "Access Denied" }),
  ).toBeVisible();
});
