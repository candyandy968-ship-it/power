import { beforeAll, expect, it, vi } from "vitest";

let errorMessage: typeof import("@/lib/api").errorMessage;

beforeAll(async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:1");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "qa-fixture-key");
  ({ errorMessage } = await import("@/lib/api"));
});

it("presents the session-expiry message and suppresses raw database messages", () => {
  expect(
    errorMessage({ code: "PGRST301", message: "private diagnostic" }),
  ).toMatch(/session has expired/i);
  expect(
    errorMessage(
      { code: "XX000", message: "private diagnostic" },
      "Retry later.",
    ),
  ).toBe("Retry later.");
});
