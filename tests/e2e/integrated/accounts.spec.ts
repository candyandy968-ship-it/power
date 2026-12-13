import { readFile } from "node:fs/promises";
import {
  expect,
  installBrowserFixture,
  session,
  staffSession,
  storefront,
  test,
  user,
} from "../../support/browser";

test("requests password recovery with a neutral acknowledgement", async ({
  page,
  backend,
}) => {
  let submitted = false;
  backend.set("POST /auth/v1/recover", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ email: user.email });
    expect(new URL(route.request().url()).searchParams.get("redirect_to")).toBe(
      "http://127.0.0.1:4173/forgot-password",
    );
    submitted = true;
    return { json: {} };
  });
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Request reset link" }).click();
  await expect(page.getByText(/If an account/i)).toBeVisible();
  expect(submitted).toBe(true);
});

test("admin sees shared settings and can export a loaded report", async ({
  page,
  backend,
}) => {
  staffSession(backend, "admin");
  backend.set("POST /rest/v1/rpc/get_store_settings", {
    json: { ...storefront, pos_open: true, pos_methods: ["cod"] },
  });
  backend.set("POST /rest/v1/rpc/analytics_revenue_trend", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ p_days: 7 });
    return { json: [{ day: "2026-01-05", revenue: 989, orders: 1 }] };
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await page.goto("/admin/store");
  await expect(
    page.getByRole("button", { name: "Publish settings" }),
  ).toBeVisible();
  await page.goto("/admin/reports");
  await page.getByRole("button", { name: "Load report" }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  const contents = await readFile(await download.path(), "utf8");
  expect(contents).toContain(',"989","1"');
});

test("signing out clears the saved address from the storefront", async ({
  page,
  backend,
}) => {
  backend.set("POST /auth/v1/token", { json: session });
  backend.set("GET /rest/v1/profiles", {
    json: { ...user, role: "customer", name: "QA Customer", phone: null },
  });
  backend.set("GET /rest/v1/saved_addresses", {
    json: [
      {
        id: "qa-address",
        label: "Home",
        line: "Private QA address",
        is_default: true,
      },
    ],
  });
  backend.set("POST /auth/v1/logout", { json: {} });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/addresses");
  await expect(
    page.getByText("Private QA address", { exact: true }),
  ).toBeVisible();
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign Out", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/addresses");
  await expect(
    page.getByText("Sign in to manage addresses", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Private QA address", { exact: true }),
  ).toHaveCount(0);
});

test("expired recovery proof is removed from the URL and rejected", async ({
  page,
  backend,
}) => {
  const proof = "synthetic-expired-recovery-proof-012345";
  backend.set("POST /auth/v1/verify", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      type: "recovery",
      token_hash: proof,
    });
    return {
      status: 403,
      json: { code: "otp_expired", msg: "Synthetic expired proof" },
    };
  });
  await page.goto(`/forgot-password#recovery_token=${proof}`);
  await expect(
    page.getByRole("heading", { name: "Choose a new password" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page
    .getByLabel("New password", { exact: true })
    .fill("SyntheticPassword!24");
  await page.getByLabel("Confirm new password").fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("alert")).toContainText("invalid or expired");
});

test("an admin publish pauses checkout in a separate guest context", async ({
  page,
  backend,
  browser,
}) => {
  staffSession(backend, "admin");
  const initialSettings = {
    ...storefront,
    pos_open: true,
    pos_methods: ["cod"],
  };
  backend.set("POST /rest/v1/rpc/get_store_settings", {
    json: initialSettings,
  });
  backend.set("POST /rest/v1/rpc/update_store_settings", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      p_revision: storefront.revision,
      p_online_open: false,
    });
    const published = {
      ...storefront,
      revision: storefront.revision + 1,
      online_open: false,
    };
    backend.set("GET /rest/v1/storefront_settings", { json: published });
    return { json: { ...initialSettings, ...published } };
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!24");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await page.goto("/admin/store");
  await page.getByRole("switch", { name: "Online orders" }).click();
  await page.getByRole("button", { name: "Publish settings" }).click();
  await expect(page.getByText(/settings published/i).first()).toBeVisible();

  const guest = await browser.newContext({
    baseURL: "http://127.0.0.1:4173",
    serviceWorkers: "block",
  });
  try {
    await installBrowserFixture(guest, backend);
    const storefrontPage = await guest.newPage();
    await storefrontPage.goto("/menu");
    await storefrontPage
      .getByRole("button", { name: "Quick add QA Pizza to cart" })
      .click();
    await storefrontPage.goto("/checkout");
    await expect(
      storefrontPage.getByText(/Online ordering is paused/),
    ).toBeVisible();
    await expect(
      storefrontPage.getByRole("button", { name: "Place Order" }),
    ).toBeDisabled();
  } finally {
    await guest.close();
  }
});
