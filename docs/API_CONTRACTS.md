# API and integration contracts

## Contract status

“Current” describes what the client sends or consumes at revision `747cadd`. The deployed schema, policies, function bodies and authenticated behavior were unavailable for verification. “Planned” defines work for future tasks and carries no claim of deployment. Use [TASKS.md](TASKS.md) for ownership.

## Current transport, identity and errors

- `src/lib/supabaseClient.ts` uses `@supabase/supabase-js` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Signed-in calls use the Supabase session. In SSR, the public product loader uses the same client configuration. There is no app-defined HTTP base path.
- `auth-api.ts` invokes Supabase Auth `signInWithPassword({email,password})`, `signUp({email,password,options:{data:{name,phone}}})`, and `signOut()`. Sign-up reports `needsEmailConfirm` when no session is returned. Profile fetch expects exactly one row for the authenticated user. Profile edits send only trimmed `name` and `phone`; staff role edits update `role` independently. Signup-to-profile creation is an expected database trigger. Email confirmation depends on Supabase project configuration.
- Adapters generally throw on Supabase errors. `errorMessage` presents application-safe `PC:` messages from trusted backend exceptions and maps `23505`, `23503`, `42501` and `PGRST301` to friendly text. Other errors produce a generic fallback where this helper is used. `.maybeSingle()` lookups may return null. Signed-out own-order reads return an empty collection, and signed-out own stats return zero. Some route queries currently treat failures as empty results.
- IDs are opaque strings except human-readable order numbers and slugs. Prices are displayed in PKR. Adapters normalize numeric strings where shown. ISO timestamps are used for ordering/date comparisons; display strings may use browser locale. Domain enums reside in `src/lib/types.ts`.

## Current PostgREST tables

Audience describes the consuming UI and the expected authorization boundary. The policy definitions themselves are unavailable.

| Relation | Read projection and filtering | Writes and expected authorization |
| --- | --- | --- |
| `categories` | `*, products(count)`, ascending `sort_order`. Public adds `is_visible=true` and `products.is_available=true`. Row maps name, slug, icon, image and count. | Staff create/update/visibility/reorder/delete with `name,slug,icon,image_url,is_visible,sort_order`. Reorder currently issues one update per ID. |
| `products` | Public list and slug lookup use `*, categories!inner(slug)` with `is_available=true` and `categories.is_visible=true`. This keeps the public projection consistent for staff sessions with broader RLS access. Staff full list uses `*, categories(slug)` and sorts by name. Maps `category_id,price,old_price,rating,review_count,short_description,description,ingredients,nutrition,badges,gallery,image_url,popular,recommended,is_available`. | Staff create and edit catalog fields, bulk availability or delete by IDs. Creation derives slug; edit preserves it, resets gallery to the submitted image or an empty array, and leaves nutrition to its existing value. |
| `add_ons` | `*`, sorted by `group_name,name`, public uses `is_active=true`. | Staff CRUD and individual active/price updates. Fields `name,price,group_name,is_active`. |
| `orders`, `order_items` | `*, order_items(name,qty,price,product_id,addons)`. Staff list newest 500 or since a timestamp; customer latest 50 filtered by `customer_id`; customer drawer latest 5. Stats query totals/status. | Creation uses `place_order`; staff status update filters on `order_number`. Item prices represent unit price with add-ons included; `addons` contains `{id,name,price}` snapshots where available. |
| `profiles` | Own profile by Auth ID; staff filters by role or email; customer stats join profile ID to order customer ID in the client. Expected fields `id,email,name,phone,role,created_at`. | Owner name/phone update; authorized staff role assignment to an existing account. Roles `customer,manager,admin,developer`. |
| `reviews` | Public approved rows, newest first, with optional exact `product_name`; staff reads all. Fields `id,author,rating,product_name,body,status,featured,created_at`. | UI submits new reviews with `status=pending`; staff updates status/featured or deletes. Statuses `approved,pending,hidden`. |
| `offers` | Public active banners ordered by `sort_order`; staff reads all. | Staff create, pause/activate and delete. `title,subtitle,tag,cta,image_url,is_active,sort_order`. |
| `promo_codes` | Staff list by `created_at`; customer validation uses RPC. | Staff CRUD with `code,discount_type,discount_value,usage_limit,expires_at,active`. Also reads `usage_count`. Type `percent\|flat`; limit and expiry may be null. |
| `saved_addresses` | Signed-in read sorted by `created_at`; depends on RLS for owner scoping. Fields `id,customer_id,label,line,is_default`. | Owner CRUD; insert sets first as default based on current read; explicit default change is a clear followed by set. |
| `notifications` | Signed-in read sorted newest first; depends on RLS for owner scoping. `id,customer_id,title,body,created_at,unread,type`. | Customer marks own unread rows read. Creation is expected server-side. Types `order,promo,review,news`. |
| `activity_logs` | Staff recent rows (200 by default) via `created_at`; `id,actor_id,actor_name,action,target,module,level,created_at`. | Manual events use `log_activity`. Database-side audit events need verification. Levels `info,warning,critical`. |
| `reports` | Staff latest 50 history rows. Reads `id,type,format,range,status,created_by_name,created_at`. | UI inserts `processing` with a browser-generated ID and updates to `ready`. Type accepts `failed`; current generator does not write it. |

Order status values are `pending`, `preparing`, `baking`, `out_for_delivery`, `delivered`, and `cancelled`. Order sources are `online` and `pos`. Methods are `cod`, `easypaisa`, and `jazzcash`, with POS cash translated to `cod`. Allowed status transitions and permitted actors require a database contract.

## Current RPCs

These names and wire shapes are taken from `src/lib/api.ts` and the consuming routes.

| RPC | Inputs | Response consumed |
| --- | --- | --- |
| `validate_promo` | `p_code` (trimmed string) | First row or single object `{code,discount_type,discount_value}`. Missing row becomes a friendly invalid/expired error. Preview only. |
| `place_order` | `p_customer_name,p_phone,p_address,p_payment,p_source,p_notes,p_transaction_id,p_promo_code,p_manual_discount_percent,p_items`. Text fields are trimmed as applicable. Notes/reference/promo may be null. Discount defaults to zero. `p_items=[{product_id,qty,addon_ids}]`. | First row or single object `{order_number,subtotal,discount,delivery_fee,tax,total}`. Missing row is an error. Browser sends no prices or customer ID. |
| `track_order` | `p_order_number` trimmed and uppercased, nullable `p_phone` trimmed | A single order-shaped object with embedded items or null, mapped by the same order mapper. The client expects owner/staff access or matching guest phone proof. |
| `log_activity` | `p_action,p_target,p_module,p_level` | Error or success; the client consumes no returned data. |
| `analytics_revenue_trend` | `p_days` | Rows `day,revenue,orders`; UI turns date into localized weekday label. |
| `analytics_category_sales` | `p_days` | Rows `name,value`. |
| `analytics_peak_hours` | `p_days` | Rows `hour,orders`. |
| `analytics_customer_growth` | None | Rows `month,newCustomers,returning` with this case. |
| `analytics_payment_split` | `p_days` | Rows `name,value`. |
| `analytics_top_products` | `p_days,p_limit,p_direction` (`best` or `slow`) | Rows `name,sold`. |
| `report_orders` | `p_days` | Rows `order_id,created_at,status,total,payment_method`. |
| `report_items` | `p_days` | Rows `product_name,quantity_sold,revenue`. |
| `report_payments` | `p_days` | Rows `payment_method,orders,total`. |
| `report_taxes` | `p_days` | Rows `day,tax_collected,taxable_revenue`. |

`mapOrder` expects `order_number,customer_name,phone,total,status,source,payment,placed_at,address,notes,transaction_id,promo_code,subtotal,discount,delivery_fee,tax,order_items`; several fields have defaults for older rows. Missing aggregate data is presented as an empty array by report/analytics wrappers.

The `orders-realtime` channel subscribes to `postgres_changes` for `*` events on `public.orders` and `public.order_items`. Consumers invalidate reads and remove the channel on cleanup. Verify publication membership, concurrent subscribers, permissions and reconnect behavior. Customer orders poll at 15 seconds; tracking polls at 8 seconds while not terminal. Logs poll at 30 seconds. The notification order-status trigger, Realtime publication and Supabase Auth callback configuration have no source definitions here.

## Current external integrations

- WhatsApp is a `wa.me` link with URL-encoded copy. Phone/email are static contact details, with direct links in some screens. Home and Contact embed OpenStreetMap. The root loads Google Fonts. These are browser integrations. Live account destinations, map pins and provider availability remain unverified.
- EasyPaisa and JazzCash online display static merchant instructions and collect a manual transaction reference. POS stores the chosen method on the order. No SDK, gateway API, callback, settlement workflow or payment credential is wired.
- Lovable supplies build config, assumes published Git history stays intact, and accepts some UI error reports through editor-provided browser hooks. Nitro generates Cloudflare build output. No production release identity or provider deployment receipt is tracked.
- Auth email/password uses Supabase. Reset mail, OAuth, staff passkeys, contact form delivery, newsletters, and outbound order/customer messaging have no implemented provider contract. Install UI listens for `beforeinstallprompt`; no current PWA asset or cache contract.

## Planned contract changes

Agree on database signatures and update this section before first consumer integration.

| Owner | Interface and acceptance boundary |
| --- | --- |
| BE-01, BE-02 | Commit an executable Supabase schema, generated types, and an actor/operation matrix. Require authenticated identity and ownership for personal records, explicit staff grants for operations/reporting, and developer-only actions where agreed. Define role-change audit actor, result, and permission refresh. |
| BE-03 | Preserve current order enum and snapshot compatibility. Extend placement with retry identity, atomic pricing/promo consumption/order writes, and stable outcomes for rejected or repeated calls. Define canonical PKR rounding, status permissions, effective configuration input, and safe guest proof/receipt scope. Keep phones out of URL and log data. |
| BE-04 | Expose a versioned public store view and staff-only config mutations. Public consumers receive effective hours, delivery rules, checkout text/methods and presentation config; maintenance and payment choices must be enforced in the applicable write paths. Keep edits atomic and avoid publishing credentials. |
| BE-05 | Specify Auth redirect origin and recovery session behavior. Provider OAuth and staff reset/invites require an explicit supported alternative or a configured provider. Supabase Auth Admin operations use a trusted server with auditable authorization. |
| BE-06 | Define report date bounds, business timezone, stable report identity, artifact/download semantics, and retry/failure handling. Match real MIME/format to advertised control. Exports encode untrusted text safely for HTML and spreadsheets and use authorized download access. |
| BE-07, BE-08 | Establish atomic default-address and catalog-reorder operations; enforce visibility, stable review association and pagination semantics. Define any approved messaging/marketing endpoint with validation, consent as applicable, permitted caller, durable acknowledgement and explicit failure. |
| BE-09 | Define kitchen queue/transition, inventory and settlement contracts only after operations approval. Preserve interpretable history and provider mode. A later gateway needs authenticated provider confirmations, deduplication and reconciliation before any UI claims verified payment. |

## Clean-project implementation on `overnight/backend-database`

These migrations implement the contract on an isolated schema reconstructed from repository evidence. The deployment and upgrade conditions are in [overnight-backend.md](overnight-backend.md).

- Client placement inputs and totals stay the same. `place_order` accepts optional `p_retry_key` (UUID v4). The owning caller must reuse one key for retries of the same logical purchase. Equivalent normalized item add-on order and promo casing replay the same amounts and order number. A different actor or changed payload gets a conflict. Existing callers may omit the key and do not get network-retry deduplication.
- Signed-in owners and staff can track their authorized orders. A guest order requires its high-entropy order number plus phone proof submitted in the body. Failed proof is capped at 12 attempts per guest order per 10 minutes. The response keeps snapshots and financial amounts for existing consumers and omits private customer fields. Signed-in orders require the signed-in owner or staff.
- Staff progress orders `pending → preparing → baking → out_for_delivery → delivered` online and `pending → preparing → baking → delivered` for POS. Admin/developer can cancel before delivery. Status retries that leave the same status produce no new event. Status updates are audited and notify the signed-in customer when present.
- `kitchen_queue` returns `order_number,source,status,placed_at,items` for managers, admins and developers. Each item supplies `name,qty,add_ons` (display names). `advance_kitchen_order(p_order_number,p_expected_status)` advances an order or rejects stale state. The existing source-specific order transition and notification logic also applies to kitchen changes.
- `storefront_settings` exposes revision, online availability/methods, fee, tax and display hours. `get_store_settings` and `update_store_settings` require admin/developer and include POS availability/methods. Settings changes use a revision check. Placement applies effective availability, methods, fee and tax. The settings editor and preview consumption remain frontend integration work.
- `add_saved_address`, `set_default_address` and `reorder_categories` are atomic RPCs. Own-order stats use `my_order_stats`. The plain current table projections remain available under RLS.
- `submit_contact` validates fields, creates a durable inbox record and returns its UUID. Inbox reads and `mark_contact_handled` require admin/developer. A successful receipt confirms storage. Operator assignment and delivery/notification policy are external decisions.
- `requestPasswordReset` calls Supabase Auth with a same-origin `/forgot-password` redirect. The local recovery email template links to this path with a one-time hashed proof in a fragment. The frontend should consume the proof with `takePasswordRecoveryProof`, retain it in component memory and call `completePasswordReset` with the new password. It should show account-neutral request feedback. Completion uses an isolated in-memory recovery client. Each hosted site needs an exact allowlisted redirect, the matching recovery template and usable SMTP.
