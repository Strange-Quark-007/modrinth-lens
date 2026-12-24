# Modrinth Lens

An independent analytics and discovery dashboard for the public [Modrinth](https://modrinth.com) catalog.

> Not affiliated with, endorsed by, or maintained by Modrinth. All data comes from the public Modrinth API.

## Features

- **Overview (`/`)** — Catalog totals and a live feed of recently published projects with visible approval timing.
- **Explorer (`/explorer`)** — Search and multi-facet filtering (project type, environment, license/open-source, loaders, Minecraft versions, downloads, follows, and update recency) with URL-synced state and one-click discovery presets.
- **Insights (`/insights`)** — Ecosystem-wide charts covering project types, loaders and combinations, download tiers, Minecraft version support, creation and activity trends, approval delays by type, publication times, and created vs. approved trends.
- **Project Pages (`/project/[slug]`)** — Metadata, team members, version history, release-lag tracking against Minecraft releases, download charts, and a publication timeline.
- **Creator Portfolios (`/user/[username]`)** — Portfolio stats, filters, and project cards for a given creator.

## Data

Most pages fetch directly from the public Modrinth API in the browser and cache responses with TanStack Query.

The approval-time charts on `/insights` need larger samples than live search can practically fetch on demand, so they read from a Neon Postgres cache synced from the same public endpoints and served via `/api/insights/*`.

## Tech stack

- Next.js 16 (App Router, React 19, React Compiler) & TypeScript
- TanStack Query v5 & `@hey-api/openapi-ts`
- Tailwind CSS v4, shadcn, `@base-ui/react`, Recharts, `lucide-react`
- `next-intl` (`en-US`) & `next-themes`
- Neon (`@neondatabase/serverless`) for cached approval insights

## Getting started

Requires **Node.js 20+** and **pnpm 10**.

```bash
git clone https://github.com/Strange-Quark-007/modrinth-lens.git
cd modrinth-lens
pnpm install
cp .env.example .env
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

See [`.env.example`](.env.example) for all options:

| Variable                   | Description                                                      | Default                    |
| -------------------------- | ---------------------------------------------------------------- | -------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for public Modrinth API requests                        | `https://api.modrinth.com` |
| `NEXT_PUBLIC_SITE_URL`     | Public site origin for canonical/social URLs                     | —                          |
| `DATABASE_URL`             | Neon Postgres connection string for cached approval insights     | —                          |
| `CRON_SECRET`              | Bearer secret for scheduled approval sync                        | —                          |

### Scripts

- `pnpm dev` — Start the development server
- `pnpm build` / `pnpm start` — Build and run in production
- `pnpm lint` — Run ESLint, Prettier, and import-order checks
- `pnpm typecheck` — Run TypeScript typechecking
- `pnpm types:generate-modrinth` — Regenerate OpenAPI types in `src/types/modrinth`
- `pnpm db:seed-approvals` — Seed approval history into Postgres

## License

[MIT](LICENSE)
