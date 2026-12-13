import { expect, session, test, user } from "../support/browser";

test("customer registration requests confirmation and returns to sign-in", async ({
  page,
  backend,
}) => {
  backend.set("POST /auth/v1/signup", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      email: user.email,
      data: { name: "QA Customer", phone: "03000000000" },
    });
    return { json: { user, session: null } };
  });
  await page.goto("/register");
  await page.locator('input[name="name"]').fill("QA Customer");
  await page.locator('input[name="email"]').fill(user.email);
  await page.locator('input[name="phone"]').fill("03000000000");
  await page.locator('input[name="password"]').fill("SyntheticPassword!24");
  await page
    .locator('input[name="confirmPassword"]')
    .fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("sign-in establishes a customer session and staff navigation denies it", async ({
  page,
  backend,
}) => {
  backend.set("POST /auth/v1/token", { json: session });
  backend.set("GET /rest/v1/profiles", {
    json: { ...user, role: "customer", name: "QA Customer", phone: null },
  });
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/admin/orders");
  await expect(
    page.getByRole("heading", { name: "Access Denied" }),
  ).toBeVisible();
});

test("direct staff routes deny guests", async ({ page, backend }) => {
  let reads = 0;
  backend.set("GET /rest/v1/orders", () => {
    reads++;
    return { json: [] };
  });
  await page.goto("/admin/orders");
  await expect(
    page.getByRole("heading", { name: "Staff access only" }),
  ).toBeVisible();
  expect(reads).toBe(0);
});

test("opens the storefront menu through viewport-appropriate navigation", async ({
  page,
  backend: _backend,
}, testInfo) => {
  await page.goto("/");
  if (testInfo.project.name === "mobile") {
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Menu", exact: true })
      .click();
  } else {
    await page
      .locator("header nav")
      .getByRole("link", { name: "Menu", exact: true })
      .click();
  }
  await expect(page).toHaveURL(/\/menu$/);
  await expect(
    page.getByText("QA Pizza", { exact: true }).first(),
  ).toBeVisible();
});
