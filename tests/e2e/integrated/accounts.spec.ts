import {
  expect,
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
  expect((await downloaded).suggestedFilename()).toMatch(/\.csv$/);
});
