# Pindi Crust release integration

## Sequence and reviewed revisions

Integration started from `origin/main` at `e9faf0c` in a dedicated worktree. GitHub PR base and head refs were verified before reviewing each comparison.

| PR | Reviewed comparison | Integration result |
| --- | --- | --- |
| [#2](https://github.com/candyandy968-ship-it/power/pull/2) | `main...ccc08b5` | Independently mergeable. The diff adds two documents and a standalone Vercel artifact checker. It reads generated files and changes no runtime source, package, deployment configuration, or schema. Imported first in `3521381`. The roadmap describes planned work and should not be used as migration approval. |
| [#3](https://github.com/candyandy968-ship-it/power/pull/3) | `main...836f3ee` | Imported next in `b57ad49`. This is the database contract for the frontend stack. Its migrations bootstrap an empty project. An upgrade for the current hosted project is a separate release blocker. |
| [#4](https://github.com/candyandy968-ship-it/power/pull/4) | `main...b1d7b63` | The exact head is an ancestor of #5, including the later dashboard and analytics changes. Imported through #5. |
| [#5](https://github.com/candyandy968-ship-it/power/pull/5) | `836f3ee...572c2f5`, based on `overnight/backend-database` | Imported last in `36ca2b3`. Git merged cleanly. Before the integration fix, `git diff review/5 HEAD -- src supabase` was empty. The Kitchen route and generated route registration both survived. |

Use this sequence for the release PR. Incorporate the QA branch as soon as its ref is available and verify the merge against this tree. Run release gates again after that merge. The draft can serve as the review vehicle while those checks are pending. If #2 is needed on its own, it can land first. Merging #5 already brings in #4.

## Frontend overlap

All 48 changed paths in #4 also occur in #5's actual PR diff. The common list is grouped below. Braces represent distinct filenames.

- `docs/overnight-frontend.md`
- `src/components/admin/AdminShell.tsx`, `src/components/brand/Logo.tsx`, `src/components/customer/{InstallPrompt,ProductCard,SiteFooter,SiteHeader}.tsx`, `src/components/shared/{AuthProvider,Receipt}.tsx`
- `src/lib/{authorization,modules,pricing,report-export}.ts`, `src/store/{auth,prefs}.ts`
- `src/routes/_shop.{addresses,categories,checkout,contact,favorites,index,menu,notifications,order-success,product.$slug,profile,receipt,search,track}.tsx`
- `src/routes/admin.{analytics,brand,customers,developer,index,logs,maintenance,menu,orders,payments,pos,reports,store,themes,users}.tsx`, `src/routes/{admin,forgot-password,login,register}.tsx`

Among those, 14 have different tip contents in #5. They are the frontend log, `AuthProvider`, `Receipt`, `modules.ts`, `pricing.ts`, checkout, receipt, tracking, admin orders, payments, POS, store, users, and forgot-password. Six paths occur only in #5's diff. They are `use-order-attempt.ts`, `use-storefront-settings.ts`, `routeTree.gen.ts`, `_shop.cart.tsx`, `admin.kitchen.tsx`, and `permissions.ts`. Taking the already-integrated #5 head preserves the resolved variants and branch history.

## Backend contract audit

| Boundary | Findings and release gate |
| --- | --- |
| Baseline and upgrade | Nine SQL migrations reconstruct a clean schema using UUID keys, new constraints and indexes, explicit grants, RLS, an Auth profile trigger, typed RPCs and a Realtime publication update. The initial migration uses plain `CREATE` statements and will conflict with existing objects. Existing types, defaults, policies, Audit/Auth triggers, function overloads, and migration versions must be compared with an authorized schema snapshot. Rehearse an additive upgrade on representative staging data, including legacy order rows and profile backfill, before a hosted rollout. |
| Access and compatibility | Roles come from protected database state. PR #5 aligns the staff routes and controls with the role-specific API. Verify the actor matrix on the actual staging policies and grants, especially manager customer access, role changes and staff logs. Check that existing default grants or legacy triggers do not broaden access or duplicate audit and notification writes. |
| Order placement and status | `place_order` and generated types add optional `p_retry_key` and return persisted amounts. Checkout and POS supply a stable key while the attempt remains mounted. Verify legacy RPC signatures and PostgREST resolution before rollout. Orders use database locks and snapshots, an atomic promo decrement, and an audited status transition with notifications. Guest tracking/receipt uses phone proof with a per-order attempt limit and a reduced payload. Receipts and tracking share this backend projection. Retry across reloads and independent guest projections remain follow-ups. |
| Settings and Kitchen | Cart and checkout require the public `storefront_settings` view. Staff settings saves use an optimistic revision and reviewed grants. The Kitchen reads a limited view and advances using compare-and-update by expected status. These consumers require the schema to be available before the frontend is deployed. Confirm business values and the operation model, including manual payment labels, fees, hours and transition roles. |
| Auth, reporting and communications | Recovery requires the matching template, exact callback allowlist, and mail configuration. SQL reporting uses Karachi dates while the UI limits available ranges and exposes only current CSV or print output. Check server row caps on reports and legacy data. The contact inbox RPC exists; the frontend retains contact links while delivery and inbox operations await approval. |
| Deployment | Stage locally or with a fresh non-production database first. Do not link migration commands to the existing hosted project. Confirm the hosted schema and rehearse recovery before any promotion. |

## Integration fix

In `8c5d8e5`, the storefront product list and slug lookup explicitly filter visible categories through an inner PostgREST embed. PR #3's staff policies return otherwise hidden products to staff, while PRs #4/#5 reuse storefront data under a public cache key. With the previous projection, a staff storefront request could include a hidden product. The revised projection is the same for both actors. The admin catalog keeps its full projection. A disposable PostgreSQL/PostgREST test reproduced the old behavior under a synthetic manager, then verified the new filtered list and slug lookup for anon and manager.

## Verification and open gates

| Check | Result |
| --- | --- |
| Install and builds | `npm ci` passed with Node 24.22.3 and npm 11.19.1. The default and `NITRO_PRESET=vercel` builds passed with synthetic Supabase configuration. The Vercel artifact checker passed on both PR #2 alone and the combined branch. |
| Generated Vercel function | Stubbed Supabase traffic and verified HTML `200` for `/`, `/admin/kitchen`, and a seeded product. A missing product returned `404`; an upstream `503` became app HTML `500`. The Kitchen status establishes SSR route reachability. |
| PostgreSQL suites | All nine migrations, seed, and the four checked-in SQL suites passed on disposable PostgreSQL 17.12 with stand-ins for Supabase Auth roles and `auth.uid()`. Verified both order tables in the Realtime publication. |
| Local PostgREST 14.3 | Passed anon/manager catalog projection, public settings, concurrent retry, concurrent last-use promo and minimized guest tracking checks with synthetic fixtures. |
| Full lint | Fails with 3,071 errors and 14 warnings on a clean tracked export. Focused lint of the 62 changed TypeScript and JavaScript files passed. The root command still scans the mirror and existing source debt. |
| Strict TypeScript | Fails on the pre-existing `src/routes/__root.tsx:103` error boundary declaration. TanStack passes an `unknown` error and the component currently narrows it to `Error`. This path and broad lint remediation remain in QA-01's baseline work. |
| Full local Supabase transport | `supabase start` could not pull the database image because the Docker registry returned HTTP 403. The checked-in `supabase/verify-local.mjs` requires that stack. Auth mail delivery, recovery end to end and live Realtime event transport have no fresh release-branch result. The standalone SQL and REST tests above do not exercise those services. |
| QA branch | No QA ref or PR was visible in the workspace or on the remote during this review. The combined branch has no package test script or CI test workflow. Incorporation and the QA suite remain pending. |

Release sign-off is blocked by the failed quality gates, the unpublished QA branch, and the hosted upgrade and staging verification described above. All database writes from the integration checks were confined to disposable Docker fixtures.
