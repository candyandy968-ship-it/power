import { expect, test } from "@playwright/test";

test("the Vercel SSR handler distinguishes catalog hits, misses and outages", async ({
  request,
}) => {
  const listed = await request.get("/product/qa-listed");
  expect(listed.status()).toBe(200);
  expect(await listed.text()).toContain("QA SSR Pizza");

  const missing = await request.get("/product/qa-missing");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["content-type"]).toMatch(/^text\/html/);

  const outage = await request.get("/product/qa-outage");
  expect(outage.status()).toBe(500);
  expect(await outage.text()).toContain("Dish details unavailable");
});
