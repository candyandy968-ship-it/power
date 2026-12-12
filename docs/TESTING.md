# Testing requirements

## Verified baseline

Audit revision `747caddbb30cbf8fc5947c113bdff73315bd2642`. Audit commands used an isolated export of the tracked root app with the workspace's installed dependencies, Node 24.22.3 and npm 11.19.1. Checks did not alter application files or write to the configured Supabase service.

| Check | Result |
| --- | --- |
| `npm run build` | Passed. Vite 8.2.2 and Nitro produced a Cloudflare module build. |
| `npm run lint` | Failed with 4,164 errors and 16 warnings during the audit. Widespread Prettier findings and repository-wide lint scope include the tracked mirror. Resolve baseline through QA-01. |
| `./node_modules/.bin/tsc --noEmit --pretty false` | Failed. Diagnostics include exact-optional mismatches in row mapping, checkout and receipt/search data, index-signature environment access and root error-component typing. Build success does not certify type correctness. |
| Dev HTTP smoke, `npm run dev -- --host 127.0.0.1 --port 3100 --strictPort` | Every registered static screen tested returned 200, including the SSR staff loader. These responses certify route rendering only. Unknown path and the linked Kitchen, Inventory and Settings routes returned 404. `/manifest.webmanifest` and `/sw.js` returned 404. Direct `/order-success` displayed the success heading without an order. |
| Product SSR and public Supabase reads | A synthetic product URL returned 500. Read-only requests for categories, products, add-ons, offers and reviews against configured Supabase all failed at CONNECT with cloud proxy HTTP 403. The service provided no response, so SQL, policy, Auth and Realtime behavior remain unverified. |
| Headless Chromium, 390×844, external traffic blocked or intercepted | Hydrated guest visit to `/admin` showed the staff-only screen, and the mobile cart restored a version-2 test fixture after reload. Synthetic password reset and contact submissions displayed confirmation without a request to Supabase or an external delivery service. The intercepted menu quick-add check did not reach its fixture UI assertion. |
| Repository inventory | No tracked automated tests, test script, CI workflow, database migrations or seed. Installed-dependency runtime checks did not exercise a fresh dependency install or production deployment. |

## Test setup and CI gates

- QA-01 establishes repeatable `npm ci`, lint, typecheck, unit/contract tests, build and Playwright commands from the repository root and documents the pinned Node runtime. Use headless Chromium in CI with desktop and mobile projects. Report exact revision, commands, checks and redacted diagnostics.
- BE-01 provides a fresh isolated Supabase project or local stack, deterministic seed, and fixtures for upgrade verification. Exercise PostgREST, PostgreSQL RPCs, Auth and Realtime with the app's public credential plus synthetic sessions. Keep any service role inside trusted test setup. Grant each test only the actor access it needs.
- Use the same release build path as deployment for final smoke. Prefer synthetic data and mail/payment test modes. Run each CI job against isolated fixtures and reset state between scenarios. Use mocks for browser behavior and adapter error shapes. Use the real isolated backend for RLS, triggers, RPC transactions, provider callbacks and Realtime behavior.
- Gate release on P0 checks, including clean build, typecheck and lint, authorization/PII scenarios, and end-to-end online/POS order correctness. Require passing evidence for every feature included in the release. Record deferred features and external provider/configuration dependencies separately.

## Coverage matrix

| Owner | Level | Required cases |
| --- | --- | --- |
| QA-02 | Unit and adapter contract | Cart line identity by sorted add-on IDs, quantity/merge/removal, v1 fixture migration and v2 restoration, flat and percentage promo boundaries, rounding and discount order, online versus POS fee/tax, null/legacy row mapping, invalid session and friendly database error mapping. Assert adapter argument names and scalar/singleton-array response handling where applicable. |
| QA-02 | Database actor matrix | Run reads, writes and RPCs as anon, customer A, customer B, manager, admin and developer across all exposed tables, reporting, notifications, Realtime and role mutations. Verify cross-customer isolation, column-level permissions, denied staff capabilities and permitted staff paths. Compare each result to the approved BE-02 matrix. |
| QA-02 | Database orders and concurrency | Stale product prices, hidden/inactive catalog data, invalid or excessive quantities, invalid add-ons, unsupported payment/source, source and role discount rules, promo expiry and simultaneous last-use requests, duplicate placement/retry, partial failure rollback, order history compatibility and authoritative totals. Verify status permissions, notification count, and effective closure/payment settings across online and POS. |
| QA-02 | Browser order and access journeys | Guest and customer purchase, promo validation/failure, wallet reference/COD requirements, saved versus manual address, admin and manager POS, error/retry, success context, history/reorder, printable receipt and tracking including wrong guest proof. Test immediate customer account switch, logout/back navigation and refresh for private cache leakage. Check tracking/receipt proof stays out of URL and diagnostics. |
| QA-02 | Realtime and polling | Order event invalidation across tabs, cleanup, reconnect, staff permission changes and status/notification consistency. Check tracking stops polling on terminal states. Ensure authorized clients observe changes and unauthorized clients receive no private updates. |
| QA-03 | Auth and account | Signup with and without confirmation, missing profile/bootstrap, sign-in/out, recovery request privacy, expired/replayed callback, successful password update, role landing/denial and configured OAuth paths. Address races/default mutation failure, owned notifications, mark-read rollback and cross-session refresh. |
| QA-03 | Catalog and settings | CRUD and visibility under roles, hidden category contents, product SSR success/missing/backend-failure distinction, stable product slugs and review relationships, gallery preservation, concurrent reorder and pagination beyond service caps. Check visible settings as guest, on another device, and at checkout after an authorized publish. |
| QA-03 | Reports and integrations | Test filtered dates at business timezone boundaries, quarter and custom ranges, cancellations, pagination and numeric reconciliation. Validate CSV quoting and safe text rendering, actual spreadsheet MIME/extension or revised label, PDF behavior including popup denial, failure state, authorized history and repeated download. Test contact/newsletter send success and errors through a provider sandbox or approved fake transport. |
| QA-03 | Accessibility and resilience | Keyboard navigation, accessible labels and focus in forms/dialogs, status/error announcements, contrast and reduced motion. Use representative narrow/mobile, tablet and desktop sizes. Check rapid action retries, empty data, slow network and service rejection without false success or data loss. |
| QA-04 | Environment and rollout | Hosted SSR and assets, metadata/indexing, production redirects, proxy routing, install/unsupported states, permitted offline behavior and cache exclusions. Where approved, verify kitchen state updates, stock history, provider callbacks and reconciliation against synthetic fixtures. Rehearse DB upgrade and recovery with representative data before release. |

## Release evidence

Record the commit, environment, fixture version, test outcomes and approved known gaps. Link each failure to its task ID in [TASKS.md](TASKS.md). Keep the database observations distinct from browser or mocked integration observations. Any unresolved P0 authorization, order-integrity or data-isolation failure blocks release.
