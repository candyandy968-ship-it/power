# Overnight backend and database

## Evidence and release scope

The branch started from `e9faf0c` after fetching current `main`. The startup checkout was `747cadd` and lacked the four planning documents. The root application is canonical. I also read the existing architecture integration branch's deployment and handoff notes. No source SQL or migration history exists in the reviewed Git history. The `schema-api.sql` and `schema-phase*.sql` references in application comments have no matching tracked files.

[API_CONTRACTS.md](API_CONTRACTS.md) records the observed client relations, projections, argument names and response shapes. Hosted column types, constraints, policies, function bodies, Auth configuration, data and migration history are unknown. The migrations implement a reconstructed **clean-project** schema from those contracts. UUID catalog/identity keys, numeric types, constraints, indexes, security rules, retry storage and operational rules are implementation decisions. They require comparison with a hosted schema-only snapshot before planning an upgrade.

Both the configured Supabase Auth health and PostgREST HTTP probes from the selected Cloud executor returned an Envoy CONNECT 403 before TLS despite the project API hostname appearing in the enforced allowlist. This is a proxy-path failure before an application response. This leaves hosted project availability and PostgreSQL access unverified. No hosted SQL or data writes were run.

## Milestones

| Migration | Scope | Verification |
| --- | --- | --- |
| `20261212000100_baseline.sql` | Core relation shapes, foreign keys, indexes, constraints and deny-by-default RLS | Applied to disposable PostgreSQL 17 with Supabase Auth/role test fixtures |
| `20261212000200_access.sql` | Identity provisioning, role edit guard and audit, least-privilege grants and policies | `001_access.sql` passed under synthetic anon/customer/manager/admin/developer actors |
| `20261212000300_settings.sql` | Versioned settings, storefront view, admin/developer settings RPCs | Migration applied. Order defaults verified by `002_orders.sql` |
| `20261212000400_orders.sql` | Atomic order, snapshots and promo redemption, optional retry key, scoped tracking, audited transitions and notifications | `002_orders.sql` passed on PostgreSQL 17 |
| `20261212000500_catalog_customer_data.sql` | Atomic staff category reorder, customer address defaults, aggregate own-order stats | `003_settings_and_records.sql` passed |
| `20261212000600_reporting.sql` | Existing analytics/report RPCs with Karachi date boundaries, bounded date ranges, explicit cancellation treatment and trusted report author | `003_settings_and_records.sql` passed |
| `20261212000700_communications.sql` | Durable contact inbox, administrator-only reads/handled state, bounded submission | `003_settings_and_records.sql` passed |
| `20261212000800_operations.sql` | Staff kitchen queue without contact/payment details, guarded progression through existing order states | `004_kitchen.sql` passed |
| `20261212000900_access_scope.sql` | Manager profile reads limited to customers and the manager's own account | `001_access.sql` passed after clean reset |

The legacy report RPCs take a number of days. The current UI's custom dates, calendar-quarter labels, export encoding and downloadable artifacts need the reporting frontend handoff. The contact inbox gives a submission receipt. An operator must be assigned to monitor the inbox before enabling public submissions. Outbound email delivery and sender abuse protection beyond the sender/global caps require deployment decisions.

## Local setup

Use Docker, a supported Supabase CLI and Node 24. The repo config targets PostgreSQL 17. From the root, against an unlinked local stack:

```sh
supabase start
supabase db reset --local
supabase test db
supabase gen types typescript --local --schema public > /tmp/pindi-database.types.ts
node supabase/verify-local.mjs
```

`db reset --local` recreates the local database and loads synthetic seed data. Use it on a disposable stack only. The test SQL uses transactions and rolls back. The transport smoke uses local Mailpit, creates synthetic Auth and order data, and consumes the one-use seed promo. Reset the local stack before rerunning. Set `SUPABASE_CLI` to the CLI path if it is outside `PATH`. The checked-in public types were generated from the migrated PostgreSQL 17 catalog via postgres-meta and formatted with Prettier. For app smoke, supply the local API URL and public key via `.env.local` or process variables. Never copy the locally generated privileged key into Vite/browser configuration. Local Auth confirmation email requires the CLI mail catcher.

## Local verification results

- Applied all nine migrations and the seed to disposable PostgreSQL 17.12. The four SQL suites passed. They cover actor access, ownership, role audits, authoritative amounts, an injected item-write rollback, default address and category mutations, settings enforcement, reporting, the contact inbox, and kitchen progression.
- Two independent PostgreSQL sessions verified duplicate attempts return the same order number and that only one request can redeem a final promo use.
- The Cloud CLI first hit a registry 403 from `public.ecr.aws`. A Docker Hub retry downloaded the other services but did not bring up the Supabase PostgreSQL image. I verified the transport with isolated PostgreSQL 17.12, GoTrue v2.186.0, PostgREST v14.3, Realtime v2.73.2, Mailpit v1.22.3 and wal2json 2.6. The smoke scenarios passed catalog embedding, concurrent checkout and promo redemption, guest tracking, an authenticated owner's Realtime order event, Auth confirmation, recovery replay rejection, password update and sign-in, and contact submission and isolation. The standard CLI wrapper command is provided above for environments with the Supabase images available.

## Backend access rules

| Actor | Authorized operations |
| --- | --- |
| Guest | Read visible catalog/content and public settings, submit a pending review or capped contact request, preview a promo, place an online order, track a guest order with valid proof |
| Customer | Guest operations and own profile, addresses, orders and mark-read notifications |
| Manager | Customer operations plus staff order reads and kitchen progression, POS without a manual discount, customer reads, catalog/categories and review moderation |
| Admin | Manager operations plus pre-delivery cancellation, fixed POS discount, settings, reporting, promo/add-on/offer management, logs, contact inbox and customer/manager role assignment |
| Developer | Admin operations plus assigning privileged staff roles on other accounts |

All profile role edits derive the actor from protected profile state. The developer can grant additional privileged roles to other accounts. Role and status audit events are written in the same transaction as their changes. Grant scope follows the planning docs and is subject to business review before rollout.

## Existing hosted project handoff

1. Have the database owner export schema-only from an authorized machine that can reach the project. Use a session-pooler connection from the Supabase Connect panel if the direct PostgreSQL endpoint is IPv6-only in that environment. Supply credentials via a secure client configuration or password prompt. Do not share connection strings or passwords in Git or chat. Retrieve the schema dump and migration history separately from customer data. For example, with a configured PostgreSQL service and a read-only authorized role, use `pg_dump --dbname='service=pindi-schema-read' --schema-only --no-owner --schema=public --schema=auth --file=pindi.schema.sql`. On the same connection record publication membership with `select pubname, schemaname, tablename from pg_publication_tables;` and migration versions with `select version from supabase_migrations.schema_migrations order by version;` if the migration history table exists. Keep and review the dump privately, since function definitions can contain sensitive literals.
2. Compare `public` objects, RLS/grants, Auth profile trigger, RPC signatures, publications and migration history to the clean baseline. Capture the actual identifier and column types, existing status and monetary values, and current Auth settings. Produce additive upgrades against representative data and rerun checks on staging. Plain `CREATE` statements in the baseline intentionally fail on overlapping hosted objects.
3. For a **new empty non-production** Supabase project, use an isolated checkout with its own CLI link and verify the project reference in the dashboard. Run `supabase db push --dry-run` first and review the pending versions. Run `supabase db push` only for that explicitly selected empty staging project after review. Keep the default seed local. Run staging Auth, PostgREST, and Realtime tests with synthetic accounts before release. There is no approved production migration in this branch.
4. Create staging staff accounts via normal signup. Using a trusted staging SQL editor, promote the initial developer by exact verified Auth UUID with `update public.profiles set role = 'developer' where id = '<staging-auth-uuid>' and role = 'customer';`. Verify one row was updated. Subsequent role changes use application authorization and audit.

## Proposed business decisions for review

The fixture defaults mirror the observed checkout preview: PKR 149 delivery and 5% tax on the discounted subtotal for positive online orders. POS has no tax or delivery, and only admins/developers can apply the observed 10% manual discount. Wallet references are manual records. Hours are display text, with explicit online/POS open controls used by placement. Confirm actual launch rates, order transitions, cancellation actors, delivery radius and hours enforcement before rollout.

The kitchen workflow uses the existing order states. The backend adapters and SQL are available to FE-08. Existing frontend forms were left to their assigned owners. The current contact and forgot-password routes still use their demo behavior until FE-07/FE-04 call the provided adapters. Checkout/POS can adopt the optional retry key in FE-02. The checkout settings preview stays on its existing defaults until FE-02/FE-03 use the storefront view. For recovery, register the exact storefront callback URL ending in `/forgot-password` in Supabase Auth, install the checked-in recovery email template, configure hosted SMTP and verify request, email, replay rejection and password update with a synthetic staging account. Keep hosted SMTP secrets in Supabase Auth configuration. Ingredient quantities, recipes, wastage, reservations and reconciliation require an operations decision under BE-09. No stock deductions or gateway settlement assumptions are introduced.

## Commits and outstanding work

Milestone commits: `1bd196b` (baseline, access, orders and settings), `02ef974` (records, reporting and contact), `12454d3` (typed adapters, recovery and kitchen), and `172930b` (shared Realtime subscription). Use `git log --oneline origin/main..HEAD` for subsequent milestones.

Focused backend ESLint passes. The root `tsc --noEmit` retains five pre-existing diagnostics in the root error component, order success, receipt and tracking routes. The root-source ESLint scan reports 1,951 errors and seven warnings, primarily existing formatting findings. The Vercel-specific build with synthetic public variables passed the architect branch's asset, build metadata and Node SSR routing check. No Vercel deployment was requested or created. New hosted evidence would supersede assumptions above. Source rollout also requires release validation through Vercel and confirmation of the selected Vercel plan's eligibility for the intended use.
