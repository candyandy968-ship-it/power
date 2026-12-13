# Overnight frontend work

The root app on `overnight/frontend` started from `e9faf0c`. The nested `theapp/` copy stays under QA-01 ownership.

## FE-01 — Staff route and navigation safeguards

- Staff routes and navigation use the module registry. Device-local visibility settings can narrow the existing role defaults. Dashboard is always available to staff and Developer Tools is reserved for developers. Logs and Maintenance deny entry pending a reviewed access decision.
- Removed dead Kitchen, Inventory, and general Settings links, the unwired staff search and notification controls, and simulated passkey reset. Staff role changes require developer UI access and a read-back before the UI reports success. Database authorization and audit behavior still require BE-02 verification.
- Mobile navigation uses the shared Sheet, with keyboard dismissal and focus return. Profile restore rejects stale responses, the console distinguishes an unavailable profile from a signed-out session, and account or role changes cancel and clear private React Query data.
- Files changed in `704f410` (`Guard staff routes and remove unwired navigation`): `src/components/admin/AdminShell.tsx`, `src/components/shared/AuthProvider.tsx`, `src/lib/{authorization,modules}.ts`, `src/routes/admin{,.developer,.users}.tsx`, and `src/store/auth.ts`.
- Chromium at 390×844 passed synthetic guest, customer, manager, admin and developer route tests, including direct URLs, developer refresh, unavailable profile, missing links, navigation, Escape, focus return, and staff sign-out. Browser requests were isolated from the configured backend.
- `git diff --check` and ESLint for changed files passed. TypeScript reported the same ten pre-existing diagnostics as the starting branch.

## FE-02 — Checkout and order confirmation

- Checkout preserves the cart and fields on placement failure, prevents concurrent submits in the mounted form, and shows returned totals only after the existing placement adapter acknowledges the order. The confirmation is scoped to the active identity, lives in memory, and falls back to tracking on a direct URL or refresh.
- The checkout estimate is labeled and the decorative wallet QR was removed. Wallet transactions use the existing manual reference workflow.
- Files changed in `099b9fa` (`Show order confirmation only after placement`): `src/routes/_shop.{checkout,order-success}.tsx`. Changed-file ESLint and `git diff --check` passed, and two frontend TypeScript diagnostics were resolved.
- Mobile Chromium passed fixture coverage for rejected placement, retry with retained input, returned amounts, cart clearing, spoofed URL, and refresh. No order was placed against the configured service.

## FE-02 — Tracking and receipt lookup

- Guest tracking waits for phone proof and sends it only with the existing tracking RPC. The React Query key uses a random attempt ID. Missing results and service failures are distinct, unsuccessful lookups stop polling, and guest tracking omits customer details. The deployed RPC projection and rate limits still need backend verification.
- Receipt queries are separate from tracking and scoped to the signed-in identity and role. Guest receipts wait for BE-03's approved proof/projection. The signed-in receipt uses the persisted snapshot and the Karachi business timezone.
- Files changed in `bbf9b2b` (`Separate guest tracking from receipt access`): `src/routes/_shop.{track,receipt}.tsx`. Changed-file ESLint and `git diff --check` passed. Three frontend TypeScript diagnostics were resolved.
- Mobile Chromium passed fixture coverage for missing and rejected guest proof, RPC outage, successful terminal tracking, another-order reset, guest receipt denial, and owner receipt access.

## FE-02 — POS recording

- POS now describes payment as manually collected and recorded, protects the pending sale from repeated submission and cart edits, and requires a valid placement response. The confirmation includes returned totals and submitted quantities. It omits stale catalog prices. The shared receipt labels pickup COD as Cash.
- Files changed in `b553667` (`Record POS sales without claiming a payment charge`): `src/routes/{admin.pos,_shop.checkout}.tsx`, `src/components/shared/Receipt.tsx`, and `src/lib/pricing.ts`. Changed-file ESLint and `git diff --check` passed.
- Mobile Chromium passed manager POS coverage for manual EasyPaisa, an incomplete placement response, returned totals and starting a new sale. No wallet or order request reached the configured service.

## FE-02 — Staff order status and receipts

- Orders distinguish loading, service failures and empty results. Manager cancellation is blocked through both staff controls. A status update is confirmed through the existing staff lookup before success is shown. A read-back can only verify the observable result; BE-03 still owns atomic, authorized transitions.
- Staff receipt sheets use the same printable persisted snapshot and breakdown as signed-in customer receipts. The order list uses one column on narrow screens.
- Files changed in `9241dbe` (`Verify staff order changes and reuse the printable receipt`): `src/routes/admin.orders.tsx` and `src/components/shared/Receipt.tsx`. Changed-file ESLint and `git diff --check` passed.
- Desktop Chromium passed service outage/retry, manager cancellation guard, unconfirmed zero-row update, successful read-back, and print invocation against fixtures.

## FE-03 — Honest shared-settings availability

- Store and Payments show read-only current application configuration with an unavailable state for shared edits. The maintenance component no longer simulates a storefront state change. Brand and seasonal themes retain browser-local previews with accessible field names and scope labels.
- Files changed in `f66f877` (`Show shared settings as unavailable and label local previews`): `src/routes/admin.{brand,maintenance,payments,store,themes}.tsx`. Changed-file ESLint and `git diff --check` passed.
- Mobile Chromium passed read-only settings and local preview checks. A brand edit survived reload in one test browser context and did not appear in a separate context.

## FE-04 — Account forms and unavailable recovery

- Recovery now shows an unavailable page pending BE-05. Removed Google and Apple demo controls. Sign-in and registration labels point to the inputs and submit only after hydration.
- Profile distinguishes account and statistics read failures, keeps profile edits through refreshes, and reports sign-out according to the local session outcome. Address and notification reads are keyed by identity. Notifications wait for a refreshed stored read state. Address updates wait for a read-back and refresh after an interrupted default change.
- Files changed in `a3a0d71` (`Remove simulated recovery and verify saved account changes`): `src/routes/{login,register,forgot-password}.tsx` and `src/routes/_shop.{addresses,notifications,profile}.tsx`. Changed-file ESLint and `git diff --check` passed.
- Mobile Chromium passed accessible sign-in/registration controls, authentication rejection, unavailable recovery, notification error/retry, partial default-address failure, unavailable statistics, sign-out error feedback and private-address removal after sign-out. Atomic default selection is still BE-07 work.

## FE-05 — Storefront catalog and favorites

- Menu updates when product results arrive, distinguishes service failure from a valid empty list, and supports retry. Search honors category-only navigation. Category surfaces fall back to a safe icon for unknown values.
- Favorites are available on narrow screens and sale cards. The persisted preference migration drops the two legacy fixture IDs and preserves saved catalog IDs. Product detail distinguishes a missing dish from an upstream error and resets product-specific selection when navigating between dishes.
- Files changed in `26d394c` (`Repair storefront catalog loading and favorites`): `src/routes/_shop.{index,menu,search,categories,favorites,product.$slug}.tsx`, `src/components/customer/ProductCard.tsx`, and `src/store/prefs.ts`. Changed-file ESLint and `git diff --check` passed. Root TypeScript retained five pre-existing diagnostics in shared/backend files and the root boundary.
- Mobile Chromium passed menu outage/retry, delayed hydration, quick-add, mobile favorites, migration, category fallback and category/search filtering. Isolated SSR returned HTTP 200 for a listed product, 404 for a missing product, and 500 with the product-unavailable view for a failed upstream read.

## FE-05 — Staff customer and gallery safeguards

- Removed simulated messaging, blocking and unsaved notes from Customers. Customer details have a keyboard-accessible action and show load failures in the customer list and order history.
- Menu editing prevents saving changes that would discard gallery images with the current backend adapter. Editing items whose gallery the adapter can represent remains available.
- Files changed in `5b2f9fb` (`Remove simulated customer actions and protect existing galleries`): `src/routes/admin.{customers,menu}.tsx`. Changed-file ESLint and `git diff --check` passed.
- Desktop Chromium passed customer-detail and order-history failure checks, verified unavailable actions were absent, and confirmed that the editor disables a gallery-destructive save while leaving a simple item editable.

## FE-06 — Report export integrity

- Report loading and export are separate actions. Exports use CSV or browser print, and the printer treats returned text as text. CSV quotes delimiters and neutralizes formula-like text. Audit CSV shares the same encoder.
- The report controls expose the existing seven- and thirty-day RPC arguments. Customer exports identify the current record set. Quarter/custom ranges, workbook exports, and downloads of old snapshots are deferred pending the reporting contract. Existing history stays readable and new exports avoid generating unsupported saved-artifact records.
- Files changed in `8b4183d` (`Export actual CSV and printable reports from loaded data`): `src/routes/admin.{reports,logs}.tsx` and `src/lib/report-export.ts`. Changed-file ESLint and `git diff --check` passed. Root TypeScript retained the five pre-existing shared diagnostics.
- Desktop Chromium passed report read failure/retry, range arguments, downloaded CSV contents (including quoting and formula-like fields), literal text in the print document, blocked pop-up feedback, and absence of artificial history writes.

## FE-07 — Contact and storefront navigation

- Contact uses the store's existing phone, WhatsApp and email directions. Removed the simulated contact submission, unwired newsletter and placeholder social and Settings links. Removed the hardcoded notification count and misleading live branch-hours labels.
- The storefront drawer uses the shared Sheet with keyboard dismissal and focus return. Sign-out feedback distinguishes local session removal from a failure to end other sessions.
- Files changed in `06eb870` (`Replace unwired contact actions and repair storefront navigation`): `src/routes/_shop.contact.tsx`, `src/components/customer/{SiteFooter,SiteHeader}.tsx`, `src/components/brand/Logo.tsx`, and `src/components/admin/AdminShell.tsx`. Changed-file ESLint and `git diff --check` passed. Mobile Chromium verified contact link destinations, the absence of unwired actions, keyboard dismissal and navigation. Contact addresses and business details still need owner verification.

## FE-09 — Install prompt eligibility

- In `36d2513`, the prompt in `src/components/customer/InstallPrompt.tsx` appears only after a native install event, respects dismissal and disappears after app installation. It presents itself as a dismissible section and stops promising unsupported app behavior.
- Changed-file ESLint and `git diff --check` passed. Mobile Chromium verified no timer prompt, a synthetic native event, dismissal suppression and invoking the browser prompt. Manifest, service worker, split-origin and offline policy are deferred.

## FE-06 — Dashboard and Analytics read states

- The Dashboard uses Karachi midnight for recent order totals, hides shortcuts outside the current role and device visibility, and skips restricted analytics reads. Dashboard and Analytics distinguish outages from valid empty results.
- Files changed in `43cba51` (`Show reporting outages and respect dashboard permissions`): `src/routes/admin.{index,analytics}.tsx`. Desktop Chromium verified a manager made no restricted analytics requests, the date boundary used Karachi time, and failed reads could be retried. Changed-file ESLint and `git diff --check` passed.

## Review and quality gates

- Standalone changes are in [draft PR #4](https://github.com/candyandy968-ship-it/power/pull/4) against `main`. Backend-dependent consumers including Kitchen, shared settings and recovery are in [draft PR #5](https://github.com/candyandy968-ship-it/power/pull/5), stacked on the backend branch.
- On Node 24.22.3 and npm 11.19.1, the standalone build passed. The repository-wide ESLint baseline decreased from 4,164 errors and 16 warnings to 3,199 errors and 15 warnings. TypeScript decreased from ten diagnostics to five, all in `api.ts`, `supabaseClient.ts`, or the root route error boundary. QA-01 and backend own those baseline files.
- Browser fixtures used the existing development server and the installed headless Chromium. Browser and HTTP checks were isolated from the configured backend. QA-owned test and build tooling was left with QA-01.

## Remaining dependencies on the standalone branch

- FE-01 sign-off needs an approved BE-02 role matrix, backend access and audit verification, and QA-02 actor/cache coverage.
- FE-08 needs approved operations requirements and BE-09 contracts for Kitchen and Inventory, plus agreed scope and shared settings for general Settings. The repository has no approved stock model or kitchen queue/transition contract. Store Settings is a separate existing route.

- Public read-only catalog requests to the configured Supabase host both stopped at proxy CONNECT 403. Database behavior is still unverified.

## Stacked frontend integration

These consumers run on `overnight/frontend-integration`, stacked over `overnight/backend-database`. The integration starts from the verified backend contracts at `172930b` and incorporates `836f3ee`. Backend migrations and adapters are owned by the backend branch.

### FE-02 — Retryable placement

- Checkout and POS send a fresh retry key for a changed order and reuse the key for an equivalent retry while the form remains mounted. Order details and keys remain in memory. Reloading loses the attempt, so the UI still directs staff or customers to check the original order before starting another.
- Files changed in `10e6faa` (`Reuse placement attempt keys for equivalent retries`): `src/hooks/use-order-attempt.ts` and `src/routes/{_shop.checkout,admin.pos}.tsx`.
- Browser interception discarded the first checkout response. The retry used the same key, returned one confirmed order, cleared the cart and kept the key out of the URL. Changed-file ESLint and `git diff --check` passed. Integrated TypeScript had one pre-existing root error-boundary diagnostic.

### FE-02/03 — Effective charges and shared settings

- The admin editor publishes the backend versioned settings and preserves the draft on rejection. Cart and checkout read the public projection for price previews, available methods and ordering pauses. The existing backend still decides whether to accept placement and determines actual totals.
- Files changed in `0dfd102` (`Publish and consume effective store settings`): `src/components/shared/AuthProvider.tsx`, `src/hooks/use-storefront-settings.ts`, `src/lib/pricing.ts`, and `src/routes/{_shop.cart,_shop.checkout,admin.store,admin.payments}.tsx`.
- Isolated Chromium verified rejected publish, revision payloads, successful publish, effective charges after refresh in a separate browser session, method availability, and checkout blocking when online ordering is paused. Merchant details, live hours enforcement, shared branding and hosted settings remain outside the verified contract.

### FE-08 — Kitchen

- Added `/admin/kitchen` using the verified clean-project queue projection and guarded transition RPC. Managers, admins and developers can see current tickets, quantities and add-ons. The queue refreshes on order events and polls as a fallback. The UI guards against stale reads and updates from another identity.
- Files changed in `28eab27` (`Add the staff kitchen queue`): `src/routes/admin.kitchen.tsx`, `src/lib/modules.ts`, and the generated `src/routeTree.gen.ts`.
- Isolated mobile Chromium passed guest and customer denial, staff navigation, API error/retry, add-on display, stale transition rejection, successful progression and the empty queue. Actual hosted Kitchen availability remains unverified. Inventory and general Settings stay out of navigation pending approved scope and contracts.

### FE-04 — Password recovery consumer

- In `93e074c`, `src/routes/forgot-password.tsx` uses the backend Auth adapter for account-neutral reset requests and password updates. It consumes the one-time proof from the fragment, removes it from the browser address, and keeps it only in component memory.
- Isolated mobile Chromium verified request failure with retained email, neutral acknowledgement, proof removal, rejected proof, password update acknowledgement and a rejected replay. These checks used intercepted responses. Hosted callback origin, recovery template and SMTP require separate verification.

### FE-01/02 — Staff capability and status alignment

- The integrated worktree includes backend revision `836f3ee`. Activity Logs and staff management permissions follow its actor matrix. Existing browser permissions migrate to include the newly approved sections without granting them to managers. Admins can assign/remove manager access and developers control privileged roles.
- Orders offer the permitted next stage and use the typed status mutation and persisted read-back. Admin/developer POS reads restricted settings and respects configured pauses and available payment methods. Manager POS relies on backend enforcement because the settings read is admin/developer-only.
- Files changed in `9a99709` (`Align staff actions with verified backend permissions`): `src/lib/modules.ts`, `src/store/permissions.ts`, and `src/routes/admin.{orders,pos,users}.tsx`.
- Isolated Chromium passed migration from old visibility preferences, direct-route actor checks, restricted promotion controls, restricted status choices, status/read-back behavior, receipt printing and paused POS. Changed-file ESLint and `git diff --check` passed.

### FE-02 — Guest printable receipts

- Guest receipt lookup uses the backend's limited order projection and requires the original phone proof. Proof is sent in the request body, kept in component memory, and excluded from query keys and URLs. The guest print view uses only item, payment-method and persisted total fields. The signed-in receipt still uses the authorized owner/staff projection.
- Files changed in `efd5839` (`Allow guest receipts with order proof`): `src/routes/_shop.{track,receipt}.tsx` and `src/components/shared/Receipt.tsx`.
- Isolated mobile Chromium passed no lookup without proof, rejection of wrong proof, verified guest and owner receipts, receipt outage handling, omission of private contact details, and re-entry after reload.


### Integrated verification and release dependencies

- The integrated Vercel build and the architecture output checker passed with synthetic public variables. The output contained client assets and a routed Node 24 SSR function. The standalone Cloudflare build and changed-file ESLint checks passed on both branches.
- Integrated strict TypeScript has one pre-existing root-route error-boundary diagnostic in `src/routes/__root.tsx`. Release-level QA, hosted Supabase, processor or email delivery, and the production settings remain unverified.
- The verified clean-project backend supports Kitchen and store configuration. Inventory and general Settings still lack approved operational scope. The contact inbox requires an assigned operator. The hosted recovery origin, template and SMTP require setup and smoke verification. Historical export persistence, calendar-quarter/custom boundaries, shared brand settings and offline behavior are separate follow-ups.
