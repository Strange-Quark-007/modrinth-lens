# Modrinth Lens

Modrinth Lens is an **independent analytics and discovery dashboard** for the public [Modrinth](https://modrinth.com) catalog. It brings together catalog-wide insights, multi-facet project exploration, release-lag tracking, and creator portfolio analytics in a single Next.js application.

> **Disclaimer:** Modrinth Lens is not affiliated with, endorsed by, or maintained by Modrinth. All metrics are derived from the public Modrinth API.

## 🚀 Key Features

- **Home Overview (`/`):** Catalog totals, a recently published feed with visible approval timing, and a data-scope notice.
- **Project Explorer (`/explorer`):** Full-text search and multi-facet filtering by project type, environment, open-source status, loader, Minecraft version, downloads, follows, and update recency—with URL-synced filter state.
- **Curated Discovery Presets:** One-click explorer presets including _Early Traction_, _Underfollowed_, _Niche Favorite_, _Hidden Gems_, _Popular Inactive_, _Old but Active_, _Cross-Loader Stalwarts_, and _Silent Infrastructure_.
- **Ecosystem Insights (`/insights`):** Aggregate charts for project-type composition, loader trends and combinations, download tiers, Minecraft version support, creation and activity trends, approval delay by type, and publication times.
- **Project Analytics (`/project/[slug]`):** Metadata, team members, version analytics, release lag against tracked Minecraft releases, download charts, and a publication timeline modal.
- **Creator Portfolios (`/user/[username]`):** Portfolio summary stats, lifecycle and project-type filters, and project cards.
- **Internationalization & Themes:** Built with `next-intl` (`en-US`) and `next-themes` for light/dark mode support.

## 🧩 Discovery & Version Logic

Modrinth Lens uses config-driven presets and scheme-aware version grouping to keep catalog exploration consistent:

- **Discovery Presets:** Configured declaratively in [`discovery-presets.config.ts`](src/features/explorer/discovery-presets.config.ts), feeding search facets, applied tags, and contextual refinements.
- **Version Support:** [`version-support.ts`](src/lib/version-support.ts) normalizes stable Minecraft releases into scheme-aware lines (keeping legacy `1.x` versions distinct while grouping `26.x.y` patches under `26.x`).

## 🏗️ Architecture & Data Flow

- **Direct Client-Side Queries:** The browser queries the Modrinth API directly through `NEXT_PUBLIC_API_BASE_URL`—there are no backend API routes or proxies.
- **Caching & Rate-Limit Hygiene:** TanStack Query hooks in [`src/hooks/modrinth`](src/hooks/modrinth) share centralized query keys, cache TTLs, hourly time buckets for relative facets, and batched project-version lookups.
- **Generated OpenAPI Types:** Types under [`src/types/modrinth`](src/types/modrinth) are generated from Modrinth's OpenAPI schema via `@hey-api/openapi-ts`.

```text
src/
├── app/             # Next.js App Router pages, layouts, and route shells
├── features/        # Feature UI and logic (home, explorer, insights, project, user)
├── components/      # Shared UI primitives, charts, project cards, layout, and typography
├── hooks/modrinth/  # TanStack Query hooks, query keys, cache TTLs, and API client helpers
├── lib/             # Pure helpers (formatting, version support, project types, portfolio stats)
├── messages/        # Flat dotted translation keys (en-US.json)
└── types/           # App-specific types (types.ts) and generated Modrinth OpenAPI types
```

## 💻 Tech Stack

- **Framework:** Next.js 16 (App Router, `cacheComponents`, React Compiler) & React 19
- **Language:** TypeScript 5
- **Data Fetching:** TanStack Query v5 + `@hey-api/openapi-ts`
- **UI & Styling:** Tailwind CSS v4, shadcn, `@base-ui/react`, `lucide-react`
- **Charts:** Recharts
- **Internationalization:** `next-intl` (`en-US`)
- **Theme Support:** `next-themes`
- **Analytics:** `@vercel/analytics`

## ⚙️ Getting Started

Requires **Node.js 20+** and **pnpm 10** (`pnpm@10.33.0`).

### Installation & Development

```bash
# Clone the repository
git clone https://github.com/Strange-Quark-007/modrinth-lens.git
cd modrinth-lens

# Install dependencies
pnpm install

# Configure environment variables
cp .env.example .env

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Environment Variables

| Variable                   | Description                               | Default                    |
| -------------------------- | ----------------------------------------- | -------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL for public Modrinth API requests | `https://api.modrinth.com` |

### Build & Production

```bash
# Build for production
pnpm build

# Start production server
pnpm start
```

### Additional Scripts

```bash
# Run ESLint, Prettier, and import-order checks
pnpm lint

# Run TypeScript typecheck without emit
pnpm typecheck

# Regenerate Modrinth OpenAPI types into src/types/modrinth
pnpm types:generate-modrinth
```

## ⚖️ License

This project is licensed under the [MIT License](LICENSE).
