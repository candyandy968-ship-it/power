# Overnight architecture and integration log

## 12 December 2026

Base `e9faf0c` (`origin/main`). The supplied checkout was on `747cadd`, so the architecture branch was created in a separate worktree from the current remote main with the four planning documents. The Lovable checkout and its untracked files were preserved.

| Milestone | Changes | Evidence |
| --- | --- | --- |
| `Verify Nitro's Vercel deployment output` | Added `scripts/architecture/check-vercel-output.mjs` as a release artifact check. The existing Nitro preset can produce Vercel Build Output API v3 with static assets and a Node SSR function from the root. | `npm ci --cache /workspace/.power-npm-cache --no-audit --no-fund` passed with Node `24.22.3` and npm `11.19.1`. `NITRO_PRESET=vercel npm run build` passed using explicit synthetic Supabase variables. `node --check` and the artifact check passed. A disposable Cloudflare-metadata fixture was rejected. |
| Application baseline on the same revision | Exercised the generated Vercel function locally by calling its `fetch` handler. Stubbed all outbound fetches, allowing only the synthetic Supabase product endpoint. | `/` and `/admin` returned HTML `200`. The missing product and unknown route returned HTML `404`. The staff response only establishes SSR reachability. `npm run lint` reported 4,164 errors and 16 warnings. `node_modules/.bin/tsc --noEmit --pretty false` also failed on existing diagnostics. QA-01 owns those gates. |

## Open work

- BE-01 needs authorized schema provenance and an isolated database for migration, Auth, and Realtime evidence. No hosted Supabase connection was used by these checks.
- QA-01 and FE-09 own the deployment source settings, ignore rules, and the `theapp/` disposition. Hosting configuration and authentication settings still need a preview rehearsal.
- The 22-task evaluation, release sequencing, and cross-team interfaces are recorded in the next milestone.
