import {
  test as base,
  type BrowserContext,
  type Route,
} from "@playwright/test";

export const fixtureProduct = {
  id: "c0000000-0000-4000-8000-000000000001",
  slug: "qa-pizza",
  name: "QA Pizza",
  price: 800,
  review_count: 2,
  is_available: true,
  categories: { slug: "pizza" },
};
export const storefront = {
  online_open: true,
  delivery_fee: 149,
  tax_rate: 0.05,
  online_methods: ["cod"],
  revision: 1,
  hours_label: "Test hours",
};
export const user = {
  id: "a0000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "qa@example.test",
  app_metadata: { provider: "email" },
  user_metadata: { name: "QA Customer" },
  created_at: "2026-01-01T00:00:00Z",
};
export const session = {
  access_token: "qa-session-token",
  refresh_token: "qa-refresh-token",
  expires_in: 3600,
  token_type: "bearer",
  user,
};

type Handler = { status?: number; json: unknown };
type Backend = Map<string, Handler | ((route: Route) => Handler)>;

export async function installBrowserFixture(
  context: BrowserContext,
  handlers: Backend,
) {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4173") return route.continue();
    if (url.origin !== "http://127.0.0.1:54329") return route.abort();
    const method = route.request().method();
    const handler = handlers.get(`${method} ${url.pathname}`);
    if (!handler && (method !== "GET" || url.pathname.startsWith("/auth/"))) {
      return route.fulfill({
        status: 501,
        json: { message: "Unexpected request in the browser fixture" },
      });
    }
    const result = typeof handler === "function" ? handler(route) : handler;
    return route.fulfill({
      status: result?.status ?? 200,
      json: result ? result.json : [],
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await context.routeWebSocket(/.*/, (socket) => socket.close());
}

export const test = base.extend<{ backend: Backend }>({
  backend: async ({ context }, runTest) => {
    const handlers: Backend = new Map([
      ["GET /rest/v1/products", { json: [fixtureProduct] }],
      ["GET /rest/v1/storefront_settings", { json: storefront }],
    ]);
    await installBrowserFixture(context, handlers);
    await runTest(handlers);
  },
});

export { expect } from "@playwright/test";

export function staffSession(backend: Backend, role: "manager" | "admin") {
  backend.set("POST /auth/v1/token", { json: session });
  backend.set("GET /rest/v1/profiles", {
    json: { ...user, role, name: "QA Staff", phone: null },
  });
}
