import type { TrendGranularityParam } from '@/db/types';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import type { ProjectTypeFilter } from '@/types/types';

export const INSIGHTS_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
} as const;

export function parseProjectTypeFilter(raw: string | null): ProjectTypeFilter {
  if (raw && (PROJECT_TYPE_FILTERS as readonly string[]).includes(raw)) {
    return raw as ProjectTypeFilter;
  }
  return 'all';
}

export function parseSampleLimit(raw: string | null, fallback = 500, max = 25000): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.min(max, Math.floor(parsed));
}

export function parseWindowDays(raw: string | null): number | null {
  if (!raw || raw === 'all') {
    return null;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }
  return Math.min(365, Math.floor(parsed));
}

export function parseTrendGranularity(raw: string | null): TrendGranularityParam {
  if (raw === 'day' || raw === 'week' || raw === 'month') {
    return raw;
  }
  return 'auto';
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
