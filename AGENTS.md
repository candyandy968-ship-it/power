<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Pindi Crust engineering instructions

These instructions are mandatory for work in the root application.

## Scope and ownership

- Use the repository root as the working application. The tracked `theapp/` tree matched the root app at the audit revision. Coordinate any archive, removal, or deployment change through QA-01 in [the task plan](docs/TASKS.md).
- Read [architecture](docs/ARCHITECTURE.md), [task ownership](docs/TASKS.md), [integration contracts](docs/API_CONTRACTS.md), and [testing requirements](docs/TESTING.md) before implementing a task. Work within its write set. Agree on a handoff before editing a file assigned to another active task.
- Use separate branches or worktrees for concurrent work. Integrate schema and shared contract changes before consumers that depend on them. Update the contract and tests for any intentional compatibility change in the same delivery.
- Keep changes scoped to the assigned task. Preserve unrelated edits and the Lovable history policy above. Exclude generated build output, dependency trees, local environment files, credentials, and diagnostic artifacts from changes.

## Application and data

- Use TanStack Start file routes under `src/routes/`. Keep the root and nested layout outlets. Regenerate `src/routeTree.gen.ts` through Vite when routes change.
- Use the existing UI primitives, React Query, and Zustand for their respective UI, remote-data, and local-state responsibilities. Keep database calls and row mapping in the typed integration layer. Preserve loading, error, empty, and unauthorized states.
- Put authorization and sensitive business rules in the trusted backend. For Supabase, review grants, RLS, RPC execution and identity checks, especially for role mutations, POS and discounts, tracking, personal data, and exports. Keep UI role checks for navigation and feedback. Scope private caches to the authenticated identity and invalidate them on identity change.
- Restrict browser configuration to a public Supabase URL and anon or publishable key. Keep privileged keys and provider secrets server-side. Keep phone numbers, addresses, transaction references, and tokens out of URLs, diagnostic output, and analytics.
- Version database changes as migrations with supported upgrade and recovery steps. Test policies with synthetic identities. Treat client totals as previews and persisted order totals as authoritative. Changing repricing, promo redemption, tracking, payment handling, or state transitions requires explicit contract and regression coverage.
- Show success only after the action has succeeded. Preserve user input through recoverable errors. Label manually recorded payments and unconfigured integrations accurately.

## Verification

- Run the checks in [TESTING.md](docs/TESTING.md) that cover your changes. Record commands, results, and any pre-existing failure or unavailable dependency. Keep fixtures deterministic and isolated from the configured live service.
- Protect keyboard operation, accessible names, responsive layouts, and reduced motion when changing UI. Verify privacy and role boundaries at the data layer as well as through the UI.
- Summarize changed behavior, migration impact, known limitations, and verification before handoff.
