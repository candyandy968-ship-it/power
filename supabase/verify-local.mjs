import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";

// Requires a fresh, unlinked stack using this repository's configured ports.
// Never use this fixture against hosted Auth, PostgREST, or mail.
const status = execFileSync(
  process.env.SUPABASE_CLI ?? "supabase",
  ["status", "-o", "env"],
  {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  },
);
const anonKey = status.match(/^ANON_KEY="([^"]+)"$/m)?.[1];
assert.ok(anonKey, "Local status must provide an anon key");

const api = "http://127.0.0.1:54321";
const mail = "http://127.0.0.1:54324";
function client() {
  return createClient(api, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function successful(result, operation) {
  assert.ok(
    !result.error,
    `${operation} failed (${result.error?.code ?? "unknown"})`,
  );
  return result.data;
}

async function getEmail(recipient, subject) {
  const query = new URLSearchParams({ query: `to:${recipient}` });
  for (let attempt = 0; attempt < 20; attempt++) {
    const search = await fetch(`${mail}/api/v1/search?${query}`);
    assert.equal(search.status, 200);
    const { messages } = await search.json();
    const match = (messages ?? []).find((message) =>
      message.Subject.includes(subject),
    );
    if (match) {
      const detail = await fetch(`${mail}/api/v1/message/${match.ID}`);
      assert.equal(detail.status, 200);
      return detail.json();
    }
    await delay(500);
  }
  assert.fail(`Local mail catcher did not receive ${subject}`);
}

const anon = client();
const catalog = successful(
  await anon.from("products").select("id,slug,categories(slug)"),
  "Embedded catalog read",
);
assert.ok(
  catalog.some(
    (p) => p.slug === "demo-margherita" && p.categories.slug === "demo-pizzas",
  ),
);
assert.ok(!catalog.some((p) => p.slug === "hidden-demo-pizza"));
const settings = successful(
  await anon.from("storefront_settings").select("*").single(),
  "Storefront view",
);
assert.equal(settings.delivery_fee, 149);

const line = {
  product_id: "20000000-0000-4000-8000-000000000001",
  qty: 1,
  addon_ids: [],
};
const order = {
  p_customer_name: "Synthetic Guest",
  p_phone: "03001234567",
  p_address: "Synthetic address",
  p_payment: "cod",
  p_source: "online",
  p_notes: null,
  p_transaction_id: null,
  p_promo_code: null,
  p_manual_discount_percent: 0,
  p_items: [line],
};

const replayKey = crypto.randomUUID();
const duplicates = await Promise.all(
  Array.from({ length: 2 }, () =>
    client().rpc("place_order", { ...order, p_retry_key: replayKey }),
  ),
);
const first = successful(
  duplicates[0],
  "First concurrent retry participant",
)[0];
const second = successful(
  duplicates[1],
  "Second concurrent retry participant",
)[0];
assert.deepEqual(first, second);
assert.equal(first.total, 1199);

const competing = await Promise.all(
  Array.from({ length: 2 }, () =>
    client().rpc("place_order", {
      ...order,
      p_retry_key: crypto.randomUUID(),
      p_promo_code: "DEMO10",
    }),
  ),
);
assert.equal(
  competing.filter(({ error }) => error?.code === "22023").length,
  1,
);
const promoOrder = competing.find(({ error }) => !error)?.data?.[0];
assert.equal(promoOrder?.total, 1094);

const guestResult = successful(
  await anon.rpc("track_order", {
    p_order_number: first.order_number,
    p_phone: "03001234567",
  }),
  "Guest tracking",
);
assert.equal(guestResult.order_number, first.order_number);
assert.equal(guestResult.order_items[0].price, 1000);
assert.ok(!("phone" in guestResult));
assert.ok(!("address" in guestResult));

const email = `verify-${crypto.randomUUID()}@example.test`;
const oldPassword = `old-${crypto.randomUUID()}`;
const newPassword = `new-${crypto.randomUUID()}`;
const customer = client();
const registration = successful(
  await customer.auth.signUp({
    email,
    password: oldPassword,
    options: { data: { name: "Synthetic" } },
  }),
  "Confirmation signup",
);
assert.equal(registration.session, null);
const confirmation = await getEmail(email, "Confirm");
const confirmationLink = confirmation.HTML.match(
  /href="([^"]+\/auth\/v1\/verify[^"]+)"/,
)?.[1];
assert.ok(confirmationLink, "Local confirmation link missing");
const confirmUrl = new URL(confirmationLink.replaceAll("&amp;", "&"));
assert.equal(confirmUrl.origin, api);
assert.ok(
  [302, 303].includes((await fetch(confirmUrl, { redirect: "manual" })).status),
);

const signedIn = successful(
  await customer.auth.signInWithPassword({ email, password: oldPassword }),
  "Initial sign-in",
);
const ownProfile = successful(
  await customer.from("profiles").select("id,role").single(),
  "Provisioned profile",
);
assert.deepEqual(ownProfile, { id: signedIn.user.id, role: "customer" });
const address = successful(
  await customer.rpc("add_saved_address", {
    p_label: "Demo",
    p_line: "Synthetic address",
  }),
  "Atomic saved address",
);
assert.equal((Array.isArray(address) ? address[0] : address).is_default, true);

await customer.realtime.setAuth(signedIn.session.access_token);
const queue = customer.channel("local-owner-orders");
const ownerEvent = Promise.withResolvers();
queue.on(
  "postgres_changes",
  {
    event: "INSERT",
    schema: "public",
    table: "orders",
    filter: `customer_id=eq.${signedIn.user.id}`,
  },
  ({ new: row }) => ownerEvent.resolve(row),
);
try {
  const subscribed = Promise.withResolvers();
  queue.on("system", {}, ({ extension, status }) => {
    if (extension === "postgres_changes" && status === "ok")
      subscribed.resolve();
  });
  queue.subscribe((state) => {
    if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
      subscribed.reject(new Error(`Realtime subscribe failed (${state})`));
    }
  });
  await Promise.race([
    subscribed.promise,
    delay(10000, null, { ref: false }).then(() =>
      assert.fail("Realtime subscription timed out"),
    ),
  ]);
  const [placed] = successful(
    await customer.rpc("place_order", order),
    "Signed-in order placement",
  );
  const event = await Promise.race([
    ownerEvent.promise,
    delay(10000, null, { ref: false }).then(() =>
      assert.fail("Authorized Realtime order event timed out"),
    ),
  ]);
  assert.equal(event.order_number, placed.order_number);
  assert.equal(event.customer_id, signedIn.user.id);
} finally {
  await customer.removeChannel(queue);
  await customer.realtime.disconnect();
}

successful(await customer.auth.signOut(), "Initial sign-out");

successful(
  await client().auth.resetPasswordForEmail(email, {
    redirectTo: "http://localhost:3000/forgot-password",
  }),
  "Password reset request",
);
const recoveryMail = await getEmail(email, "Reset your Pindi Crust password");
const recoveryProof = recoveryMail.HTML.match(
  /#recovery_token=([a-zA-Z0-9_-]+)"/,
)?.[1];
assert.ok(recoveryProof, "Custom recovery email proof missing");
const recovery = client();
const verified = successful(
  await recovery.auth.verifyOtp({
    type: "recovery",
    token_hash: recoveryProof,
  }),
  "Recovery proof verification",
);
assert.equal(verified.user.id, signedIn.user.id);
successful(
  await recovery.auth.updateUser({ password: newPassword }),
  "Durable password change",
);
assert.ok(
  (
    await client().auth.verifyOtp({
      type: "recovery",
      token_hash: recoveryProof,
    })
  ).error,
);
assert.ok(
  (await client().auth.signInWithPassword({ email, password: oldPassword }))
    .error,
);
successful(
  await customer.auth.signInWithPassword({ email, password: newPassword }),
  "New password sign-in",
);

const reference = successful(
  await anon.rpc("submit_contact", {
    p_name: "Synthetic Contact",
    p_email: email,
    p_subject: "Local smoke test",
    p_message: "Synthetic test message for the durable inbox.",
  }),
  "Contact submission",
);
assert.match(reference, /^[a-f0-9-]{36}$/);
const inbox = successful(
  await customer.from("contact_messages").select("id"),
  "Customer inbox isolation",
);
assert.deepEqual(inbox, []);
successful(await customer.auth.signOut(), "Final sign-out");

console.log(
  "Local Supabase verified PostgREST, order concurrency, tracking, Realtime, Auth recovery and contact submission.",
);
