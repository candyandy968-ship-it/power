# Pindi Crust overnight QA

**Release is blocked.** The hosted upgrade still needs a schema-only comparison and a staging rehearsal with representative existing data. Browser fixtures and a fresh local database can verify the release candidate independently of that work.

## Repository and coordination

- Verified the fetch and push remote as `https://github.com/candyandy968-ship-it/power.git`. GitHub reported write permission and the dry-run push succeeded before changes.
- QA started at `main` commit `e9faf0ca63a2995d7e081c37e93d92589554ac81`. PRs [#2](https://github.com/candyandy968-ship-it/power/pull/2), [#3](https://github.com/candyandy968-ship-it/power/pull/3), [#4](https://github.com/candyandy968-ship-it/power/pull/4), [#5](https://github.com/candyandy968-ship-it/power/pull/5) and [#6](https://github.com/candyandy968-ship-it/power/pull/6) were open drafts at inspection. PR #5 targets the backend branch and contains PR #4's head.
- Combined checks use a detached checkout of PR #5 at `572c2f57a6d4a8d2037d6b59fbf8a53773598b50` with QA tooling. When importing QA into PR #6, retain the domain branch versions of `api.ts`, `auth-api.ts`, `supabaseClient.ts`, the checkout, menu, receipt, order success, tracking, analytics and reports routes. The QA changes in those files resolve diagnostics in the older main implementation. The integrated domain versions already address those diagnostics. Keep QA's root error boundary type change. The Vercel checker is the same file as PR #2, so the branches share one checker. The local merge of PR #6 at `3a2e0ade1d843571077596b8e0a3a1b7a72ce20f` had the same ten conflicts and retained the architect’s public catalog filter.
- The root application is canonical for CI and Vercel verification. The tracked `theapp/` mirror is excluded from QA tooling and is pending confirmation of the live Vercel root and Lovable expectations before retirement. Both tracked copies of the runtime settings were removed. Git history remains intact.

## Run locally

Use Node `24.22.3` and npm `11.19.1`. Run these commands from the root.

```sh
npm ci --no-audit
npm run lint
npm run typecheck
npm test
npm audit --audit-level=high

export VITE_SUPABASE_URL=http://127.0.0.1:54329
export VITE_SUPABASE_ANON_KEY=qa-browser-fixture
npm run build
NITRO_PRESET=vercel npm run build
npm run check:vercel
npx --no-install playwright install chromium
npm run test:e2e -- --workers=2
```

For an existing Chromium binary, set `PINDI_CHROMIUM_PATH` to its absolute path. The browser tests serve the built Vercel handler on loopback and intercept browser backend requests. The SSR runner restricts outbound requests to the loopback product fixture. Integrated-only browser cases are selected when the checkout contains the backend migration. A main-only CI run reports why the database suites are unavailable. Rerun all gates on the integrated release commit.

For app development with real local services, copy `.env.example` to `.env.local` and use the API URL and public anon or publishable key from your disposable Supabase stack. Supply explicit values per Vercel environment when building a preview. `VITE_APP_TYPE`, `VITE_PUBLIC_APP_URL` and `VITE_STAFF_APP_URL` are optional deployment-link settings. The current release path uses a single storefront and staff origin. Service-role, database, SMTP and provider credentials belong in trusted configuration outside Vite.

On the integrated checkout, run `bash tests/database/replay-postgres.sh` with Docker. The script provisions PostgreSQL 17.12 with fixture Auth roles, applies all migrations and seed data, then checks policy behavior, transactional retries and Realtime publication membership. The separate Supabase job starts an unlinked stack with the database, Auth, REST, Realtime and mail services, resets its local database, runs `supabase test db --local` and runs `node supabase/verify-local.mjs` for real Auth, Mailpit, PostgREST and Realtime evidence.

## Verification results

| Check | Outcome |
| --- | --- |
| QA-01 main-based QA branch | Lockfile install, strict TypeScript, lint (0 errors, 6 existing Fast Refresh warnings), 7 Vitest tests, default production build, Vercel artifact routing and 8 desktop/mobile Playwright cases passed. The [GitHub Actions run with the expanded suite](https://github.com/candyandy968-ship-it/power/actions/runs/49098668935) passed its quality and audit jobs. Database steps skipped because this branch targets main without the backend migrations. |
| QA-02 and QA-03 on PR #5 | 20 desktop/mobile Playwright cases passed. Strict TypeScript, lint (0 errors, 6 existing Fast Refresh warnings), 7 Vitest tests and the Vercel build and artifact checker passed. Local SSR returned 200 for a synthetic listed dish, 404 for a missing dish and 500 with the unavailable state for an upstream outage. |
| QA-04 on the architect’s integration | Detached merge of PR #6 and QA. Lockfile install, strict TypeScript, lint, 7 Vitest tests, Vercel build and artifact verification passed. All 26 Playwright cases passed on desktop and mobile. |
| QA-02 and QA-03 on disposable PostgreSQL 17.12 | Nine migrations, the seed and all four SQL suites passed. Two simultaneous checkout attempts returned the same order number, persisted one order and consumed one promo redemption. Both order tables were in the Realtime publication. |
| QA-02 and QA-03 on disposable PostgREST 14.3 | Real HTTP calls verified that the architect’s public catalog projection agrees for anon and manager, while the manager can read the full admin catalog. The smoke also passed public settings, concurrent checkout retry and final-use promo redemption, guest lookup privacy and denied anonymous order reads. |
| QA-03 on isolated GoTrue and Mailpit | Real local signup, email confirmation, password sign-in, one-use recovery proof, password update, and the profile trigger passed against a fresh PostgreSQL database. Hosted SMTP and callback configuration still require staging evidence. |
| QA-02 on isolated Realtime | Realtime v2.73.2 used PostgreSQL 17.12 and a matching wal2json build. The synthetic owner received its order insert over the WebSocket. A separate authenticated customer received no event for that order. Reconnect and final staging configuration remain release checks. |
| QA-04 combined Supabase CLI run | The standard stack exhausted the Cloud Docker disk during image setup. After removing task-downloaded optional images, the smaller retry stalled unpacking the database image before startup. The component checks above passed individually. The integrated CI job must still run the combined local reset, pgTAP and transport commands on a runner with a working image cache. |
| QA-01 dependency inventory | The updated lockfile returned 0 findings from `npm audit`. |

Seven Vitest cases cover cart identity, add-ons and persistence, price rounding and caps, POS and empty-cart fees and safe adapter error messages. The browser fixtures cover signup and sign-in, guest/customer staff denial and navigation. The integrated tests add account-neutral recovery, expired proof handling, saved-address privacy after logout, checkout response loss and authoritative totals, guest proof and receipt privacy, POS, Kitchen, manager reporting denial, shared settings across browser contexts, CSV report contents and Vercel SSR.

Remaining acceptance coverage includes hosted email template and callback behavior, Realtime reconnect and expanded actor coverage, account-to-account switching beyond the verified logout case, broader catalog and reporting boundaries, and operator acceptance. These gates require the final integrated revision and the applicable service or staging setup.

## Security findings and owner handoff

| Finding | Disposition |
| --- | --- |
| The first npm audit reported 21 affected dependency entries, including the TanStack Start advisory [GHSA-qx66-fv34-fjm8](https://github.com/advisories/GHSA-qx66-fv34-fjm8). | Applied lockfile-compatible fixes without force and reviewed Zod separately as a major update. The post-update audit returned 0 findings. |
| Legacy Supabase public configuration was tracked in root and mirror env files. | JWT payloads identified the public `anon` role. Removed tracked runtime configuration and kept a placeholder example. A targeted filename-only scan for private keys and common privileged token formats found no matches in the tracked snapshot or reachable history. Hosted grants require independent evidence. |
| Existing main has a pre-hydration Auth form privacy issue, simulated recovery and an order success page without placement context. | FE-01/02/04 own the behavior. PR #5 adds hydration gates, recovery backed by Supabase and verified placement context. Treat the main-only branch as infrastructure work. |
| The main print report builds HTML from report cells. | FE-06 owns the UI. PR #5 uses text for printed cells and a CSV encoder. Release coverage still needs unsafe-cell regressions, date-boundary reconciliation, row-cap verification and popup denial. |
| PR #5's staff sessions may receive a broader storefront catalog projection. Known frontend and backend guest tracking and receipt flows share one limited backend payload. | The architect's PR #6 includes the catalog filter fix. Recheck projection parity on the final release commit. BE-03 owns separate guest projections, with proof kept out of browser URLs and private address, phone, notes and references omitted from guest responses. |
| The repository includes a Caddy configuration with query-selected upstream routing. | The Vercel build and local artifact checks use Nitro directly. The architect and hosting owner should verify where the Caddy configuration is exposed before release. |
| Checkout and POS preserve retry identity during a mounted attempt. A reload loses that identity. | FE-02 and BE-03 own durability across reloads and operator recovery after an uncertain placement. The database is authoritative for prices, discounts, settlement labels and allowed status changes. |

## Release checklist and rollback

- [ ] Confirm Vercel uses the repository root, Node 24, Nitro SSR routing and the intended environment configuration. Confirm commercial production eligibility with the hosting owner.
- [ ] Verify lint, strict TypeScript, build, audit, Playwright, artifact checks and fresh SQL/transport evidence on the final integrated SHA.
- [ ] Obtain an authorized hosted schema-only snapshot and migration history. Compare roles, policies, grants, triggers, RPCs and publications. Design and rehearse an additive upgrade against representative staging records, including legacy order totals and profile backfill.
- [ ] Verify a staging Vercel preview with synthetic accounts. Check Auth callback allowlists and SMTP delivery, static assets, SSR 200/404/500, database actor boundaries, Realtime and billing or quota limits. Review operator workflows and recovery of uncertain POS or checkout attempts.
- [ ] Record launch settings, owner acceptance, migration versions, health thresholds and previous compatible Vercel deployment. Inventory, general settings, hosted contact operations, payment settlement, historical export artifacts and offline behavior need explicit launch dispositions.
- [ ] Before promotion, record the recovery point and rehearse both app rollback and database recovery on staging. Monitor checkout errors and duplicates, order and promo counts, Auth mail delivery, Realtime disconnects and Vercel SSR errors without logging phones, addresses, payment references or tokens.

Roll back the application by restoring the previous compatible Vercel deployment. Keep additive schema changes in place if the previous app supports them. For a data incident, pause affected order entry through an approved operator control, preserve evidence and have the database owner choose the rehearsed forward fix or approved recovery point. Reconcile orders and promo redemptions before reopening. The reconstructed clean schema has no verified upgrade or rollback path for the existing hosted project.
