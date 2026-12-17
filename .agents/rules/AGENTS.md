---
trigger: always_on
---

# AGENTS.md

Single-package Next.js 16 App Router observatory over the public Modrinth API. **Stack:** React 19, TanStack Query, next-intl, Tailwind v4, shadcn/`@base-ui/react`, Recharts. **Toolchain:** pnpm only (`pnpm@10.33.0`); no API routes/proxy; no test suite. README is default create-next-app boilerplate.

## Commands

```bash
pnpm dev
pnpm lint # ESLint + Prettier + import order
pnpm exec eslint --fix <paths> # auto-fix touched files
pnpm exec tsc --noEmit # typecheck (no script)
pnpm build
pnpm types:generate-modrinth # remote OpenAPI -> src/types/modrinth
```

- **Verification:** run `pnpm exec tsc --noEmit` and `pnpm lint`. Windows PowerShell does not support `&&`; run commands separately.

## Product & Organization

- **Home (`/`):** catalog overview stats, recently published feed with approval timing, and data-scope notice.
- **Explorer (`/explorer`):** searchable/filterable project browser. Filter state round-trips through URL query params (`buildExplorerUrl` in `src/features/explorer/explorer-page.tsx`); keep URL parse/serialize and `ExplorerFiltersState` in sync.
- **Insights (`/insights`):** aggregate sections for project-type composition, loaders/trends/combinations, download tiers, Minecraft version support, creation/activity trends, approval delay by type, and publication times.
- **Project/User:** `/project/[slug]` shows metadata, team, version analytics, release lag against tracked Minecraft releases, download charts, and a publication timeline modal. `/user/[username]` shows portfolio stats, lifecycle/type filters, and project cards.
- **Code layout:** route shells in `src/app`; feature UI/logic in `src/features/*`; shared UI/charts/cards in `src/components/{ui,charts,project,layout,typography}`; Modrinth queries in `src/hooks/modrinth`; pure helpers in `src/lib`; app-specific types in `src/types/types.ts`.
- **Metrics semantics:** all values derive from public Modrinth endpoints. Approval durations use visible draft/upload/approval timestamps, not moderation queue time; keep UI disclaimer copy aligned.

## Architecture & Data

- **Data access:** browser calls Modrinth directly through `NEXT_PUBLIC_API_BASE_URL` (`.env`, usually `https://api.modrinth.com`) using TanStack Query hooks in `src/hooks/modrinth/*` and `src/lib/api-client.ts`. Register query keys in `query-keys.ts`; cache TTLs live in `CACHE_TTL`, with defaults in `QueryProvider`.
- **Rate-limit hygiene:** reuse existing hooks/helpers and batched/chunked project-version queries; avoid ad hoc per-project requests. Relative time facets use `getHourlyUnixBucket` so facet timestamps and query keys stay stable within the hour.
- **User-Agent:** browser `fetch` owns UA. Custom `User-Agent` headers belong only on server-side fetches (`generateMetadata`), never the browser API client.
- **Catalog scope:** `BASE_PROJECT_TYPES` / `BASE_PROJECT_TYPE_FACET` in `src/hooks/modrinth/client.ts` exclude Modrinth server listings (`minecraft_java_server`); reuse them for catalog searches and aggregate counts.
- **Presets:** config-driven from `src/features/explorer/discovery-presets.config.ts`, feeding facets, applied tags, descriptions, and contextual refinements. Keep `src/messages/en-US.json` keys/templates in sync. Search facets are AND across groups, OR within; Modrinth treats `versions!=X` as "supports some other version", not exclusion.
- **Version logic:** `src/lib/version-support.ts` parses stable versions/series and derives latest/recent major releases; reuse it instead of ad hoc version parsing.
- **Framework:** `next.config.ts` enables `cacheComponents`. Dynamic routes wrap client content in `<Suspense>` and use an `await connection()` marker; preserve those boundaries when adding dynamic server-rendered routes.
- **i18n:** `en-US` only; flat dotted keys in `src/messages/en-US.json` are nested at request time. Use `useT`/`getT` from `@/i18n/utils`.
- **Generated types:** `src/types/modrinth/**` comes from OpenAPI and is overwritten by codegen; never hand-edit it. Put app-specific types in `src/types/types.ts`.
