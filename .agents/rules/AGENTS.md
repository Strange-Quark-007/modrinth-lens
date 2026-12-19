---
trigger: always_on
---

# AGENTS.md

Client-side Next.js 16 App Router app over the public Modrinth API (no backend/API routes, no tests). **Toolchain:** `pnpm` only.

## Commands

- `pnpm dev` | `pnpm build` | `pnpm typecheck` | `pnpm lint` | `pnpm exec eslint --fix <paths>` | `pnpm types:generate-modrinth`
- Skip `pnpm typecheck`, `pnpm lint`, and `pnpm build` for small edits; for larger changes, run `pnpm typecheck` and `pnpm lint` separately

## Invariants

- **Dynamic routes:** `cacheComponents` is enabled; wrap client content in `<Suspense>` and keep `await connection()`.
- **Types:** never edit `src/types/modrinth/**` (generated); put app types in `src/types/types.ts`.
- **API & cache:** fetch via `src/lib/api-client.ts` & `src/hooks/modrinth/*`; register keys in `query-keys.ts` (`CACHE_TTL`, defaults in `QueryProvider`). Reuse batched hooks and `getHourlyUnixBucket`; never set custom `User-Agent` in browser fetches.
- **Catalog & facets:** reuse `BASE_PROJECT_TYPES`/`BASE_PROJECT_TYPE_FACET` (`client.ts`) to exclude `minecraft_java_server`. Facets are AND across groups, OR within; `versions!=X` means "supports another version", not exclusion.
- **Versions & metrics:** use `src/lib/version-support.ts` (`1.x` distinct, `26.x.y` -> `26.x`). Approval durations reflect public draft/upload/approval timestamps, not queue time.
- **Explorer & i18n:** sync `ExplorerFiltersState` <-> `buildExplorerUrl` (`explorer-filters.ts`) and `discovery-presets.config.ts` <-> `src/messages/en-US.json` (flat dotted keys via `useT`/`getT`).
- **Comments/Git:** why-comments only; never commit/amend/rebase/push unless asked; keep suggested commit messages concise (subject + short bullets, no file paths or prose).
