# Pindi Crust system architecture

## Audit baseline

- Reviewed Git revision `747caddbb30cbf8fc5947c113bdff73315bd2642` on branch `work`. The tracked app/configuration is duplicated under `theapp/`. A recursive comparison of the two trees, excluding the nested copy and generated dependencies/output, found no differences. The root package was used for the checks and is the working baseline for the plan. Deployment ownership of the copy is unverified.
- The checkout contains 332 tracked files, including 47 root route components and their tracked mirror under `theapp/`. Source evidence covers routes, UI components, stores, adapters, server entry points, dependencies, configuration, assets, and the generated route inventory. The repo has no tracked SQL or migrations, Supabase project configuration, seed data, automated tests, CI workflow, or root setup guide. SQL filenames mentioned in code comments are references to files absent from this revision.
- A completed feature in the inventory has an implemented source path or a verified local interaction, as indicated. Database-backed behavior remains conditional until verified in a controlled project. Unauthenticated public catalog and content reads to the configured Supabase endpoint were blocked at the cloud proxy (CONNECT 403 before a Supabase response). No hosted data was modified.

## Runtime and boundaries

```mermaid
flowchart LR
    Guest[Guest or customer browser] --> Shop[Storefront and account routes]
    Staff[Staff browser] --> Console[Staff routes]
    SSR[TanStack Start SSR on Vite / Nitro] --> Shop
    SSR --> Console
    SSR -->|Public product loader| Adapter[Supabase client and typed adapters]
    Shop -->|React Query and mutations| Adapter
    Console -->|React Query and Realtime| Adapter
    Shop --> Local[Browser storage]
    Console --> Local
    Adapter --> Auth[Supabase Auth]
    Adapter --> DB[PostgREST and PostgreSQL RPCs]
    DB --> RT[Supabase Realtime]
    RT --> Console
```

- A single React 19 / TypeScript application serves both surfaces. `src/router.tsx` builds the router and React Query client from `src/routeTree.gen.ts`. `src/routes/__root.tsx` supplies document metadata, the shared providers, auth initialization, theming, errors and toast UI. The pathless `_shop` layout supplies storefront chrome. `admin.tsx` waits for hydration/session restore and then gates the staff layout by profile role.
- `src/server.ts` wraps TanStack Start SSR and normalizes catastrophic errors. `src/start.ts` registers error middleware and CSRF for server functions. Business logic uses Supabase directly through `src/lib/api.ts`, `src/lib/auth-api.ts`, and `src/lib/supabaseClient.ts`. The tracked app has no custom REST handlers or domain server functions. The direct product detail loader performs a Supabase read during SSR. Most data screens acquire their data through component queries.
- Supabase Auth persists the session. `src/store/auth.ts` restores it and loads `profiles.role`; supported app roles are guest, customer, manager, admin and developer. `src/lib/modules.ts` and the locally persisted permissions store control sidebar visibility. Several pages also gate individual controls. `authorization.ts` has helper functions but route-wide module enforcement is absent. The admin parent checks staff membership only. Effective database authorization depends on the deployed grants, RLS and RPCs.
- Zustand persists versioned cart and promo preview, device favorites, brand fields, theme and sidebar permissions. `ThemeApplier` writes theme and brand CSS/metadata into the document. Network caches and local state have separate lifecycles. Tracking and receipt share a query-key family without user identity, and the audit found no global private-cache purge on auth changes. Treat that as a source-level isolation concern and verify the fix with synthetic sessions.
- Lovable's Vite preset provides the TanStack, React, Tailwind and Nitro build integration. The audit build produced the `cloudflare-module` preset. `Caddyfile` forwards port 81 to port 3000 by default and supports a query-selected local upstream. Its production use is unverified. Review the proxy routing boundary before exposing that configuration. `deployment.ts` supplies environment-aware staff links and route lists. The generated route tree still includes both surfaces in the same build.

## Database and order flow

The following entities are inferred from client queries. Keys below are join references visible to the client. Column types, constraints, indexes, policies, trigger bodies and function definitions require deployment evidence.

| Area | Relations observed in code |
| --- | --- |
| Identity and personal data | Supabase Auth user ID is used as `profiles.id`; `orders.customer_id`, `saved_addresses.customer_id`, and `notifications.customer_id` identify customer-scoped records. |
| Catalog | `products.category_id` and embedded `categories(slug)`; categories embed product counts; `add_ons` is a globally queried list grouped by `group_name`. |
| Ordering | `orders` embeds `order_items`. Items carry product IDs plus name, unit price and add-on snapshots. UI IDs are public-facing order numbers. `promo_codes` backs validation and staff management. |
| Content | `offers` supplies homepage banners. `reviews` serves moderation and public content. Product reviews match `product_name`, so renames can break association. |
| Operations | `activity_logs` and `reports` hold log entries and report history metadata. Analytics and reports call aggregating RPCs. No artifact storage integration is present. |
| Store configuration | `store-config.ts` is the actual shared business information source. The commented `store_info` reference has no checked-in schema or active consumer. |

Cart previews use item/add-on prices held on the device, discount first, 5% tax on the discounted subtotal, and a PKR 149 online delivery fee. Empty online carts and POS previews have zero tax and delivery. The order adapter sends item IDs, quantities and option IDs to `place_order`. It expects the database to validate and recompute authoritative totals, using its return value for POS receipts. Online checkout clears the cart on RPC success and passes the returned order number to the success route. Staff status edits send direct database updates and staff screens subscribe to Realtime invalidation. Customer history and tracking poll. Notification creation and new-user profile provisioning are described as database triggers in comments, with neither definition in the repository.

## Feature inventory

| Surface and source | Implemented at baseline | Incomplete, broken or missing |
| --- | --- | --- |
| Home, menu, categories, search, product detail and modal | Supabase-connected catalog, category filtering, sorting, search, reviews and merchandising. Product gallery and add-on selection. | Public queries filter product availability and category visibility separately. Whether products in hidden categories are excluded depends on backend behavior. Product add-ons are global. Product SSR returned 500 in this environment with remote data unavailable. Verify genuine 404s with a controlled dataset and distinguish service failures from empty data. |
| Cart, checkout and POS | Browser-persisted cart, quantity changes, promo preview, COD and two manual wallet choices, online and POS order RPC calls. POS cash maps to `cod`; POS can request a 10% discount from admin/developer UI. | Wallet transaction references are manually entered online. No gateway, verification, webhook, reconciliation, or device integration is present. POS sends no wallet reference. No visible idempotency parameter. Local fee and settings previews can diverge from backend totals. Delivery eligibility, store closures, and source-specific order rules need backend verification or implementation. |
| Order success, tracking, history and receipts | Tracking form with guest phone lookup, active polling, customer order history, reorder with currently available items/options, and printable receipts. | Direct visit to `/order-success` shows success without an order lookup. Guest tracking requires re-entering the phone, and the receipt page sends no guest proof. ETA copy is static. Tracking/receipt cache lacks identity scoping. |
| Account, profile, addresses, notifications and favorites | Supabase email/password sign-in and registration (confirmation-aware), sign-out, profile edit, personal order stats, address CRUD and in-app notification read/mark-all. Favorites persist per device. | Password reset reports success locally and no completion screen exists. Google/Apple buttons are demos. Address default changes are separate writes and can leave inconsistent state. Stale fixture IDs seed favorites. Mark-all updates the UI before persistence and leaves it marked read if the write fails. Notification generation and delivery guarantees are unverified; email, SMS and push order notifications are absent. |
| Contact, about, welcome, privacy, terms and footer | Pages render with static business content, phone/WhatsApp links where wired, OpenStreetMap embeds, and legal text. | Contact form sets local success with no delivery. Newsletter only cancels submission. Footer social links point to `#`. Verify real contact details, URLs, hours, merchant destinations and legal copy with the business owner. |
| Layout, assets and install | Responsive storefront and admin chrome, local assets, shared Tailwind/Radix primitives, light/dark controls, route metadata. | Install banner opens on a timer even without browser install support; no manifest or service worker is tracked. Separate storefront/staff deployment is partial. `robots.txt` allows crawling and staff route metadata requests no indexing. |
| Admin dashboard, orders, analytics and reports | Order queue/status updates, order receipt/print, dashboard summaries, charts, report history and export controls wired to Supabase. | Dashboard uses local date boundaries and mixed RPCs whose date rules are unknown. Some query failures render empty data. Reports simulate “This Quarter” with 90 days and “Custom” with 30 days; customer export ignores selected range. XLSX emits TSV as `.xls`, PDF uses browser print, blocked popups can appear successful, failures can leave rows processing, and history rebuilds a fresh result. Export text needs appropriate escaping for its output format. |
| Admin menu, categories, add-ons | Database adapters and management UIs for products, visibility, categories and add-ons. | Category reordering sends independent writes. Product editing retains its URL slug but replaces gallery with a single image or empty array. No media upload/storage integration, product-specific add-on assignment, stock console, or inventory model is in the repo. |
| Admin promotions, ads, reviews and customers | Promo CRUD; banner creation, activation and deletion; review moderation; customer list, recent orders and spend-based tiers. | No banner edit operation; customer notes are local, message and block controls only toast, some customer actions are disabled. Lifetime stats and staff lists can be affected by server row limits because some reads are unpaginated. |
| Admin staff, developer tools and logs | Registered accounts can be looked up and promoted/demoted through profile mutations. Logs can be filtered, polled and exported, with export logging requested by RPC. | “Passkey reset” is a toast, staff invite provisioning is absent, and module switches are local sidebar preferences. Developer route has no developer-only guard in the component or parent layout. Logs/maintenance routes exist outside the module registry, and the customer-denial log claim has no writer in the parent. Staff chrome-wide search and notification bell are unwired. Verify governance in Supabase. |
| Admin brand, themes, store, payments and maintenance | Brand/theme controls apply local changes. Store, payment and maintenance screens provide UI forms. | Brand publish and other save actions do not persist shared settings. Store/maintenance/payment controls do not authoritatively affect placement; the store fee default differs from checkout. No scheduled maintenance mode, branch configuration service, or provider administration backend. |
| Admin kitchen, inventory and general settings | Module definitions and sidebar destinations. | `/admin/kitchen`, `/admin/inventory`, and `/admin/settings` have no route and returned 404. |
| Engineering and deployment | Dev and production build commands, tracked lockfile, SSR error boundary and public static assets. | Strict type checking and lint fail. No tracked test commands, CI or database bootstrap. Both ESLint configs are tracked, including a Next-oriented file referencing an undeclared package. Generated dependency/build paths surfaced as untracked in the audit checkout. The two tracked environment files and their mirror copies are identical and contain public project configuration, including a legacy anon key. Use placeholders in examples and enforce the database access boundary. |

The implementation plan assigns these findings to frontend, backend and QA workstreams. See [the task plan](TASKS.md), [API contracts](API_CONTRACTS.md), and [test evidence](TESTING.md).
