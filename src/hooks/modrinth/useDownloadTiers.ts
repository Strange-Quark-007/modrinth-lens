import { useQueries } from '@tanstack/react-query';

import type { ProjectTypeFilter } from '@/types/types';

import {
  CACHE_TTL,
  fetchModrinthFacetCount,
  getProjectTypeFacet,
  useModrinthCountQuery,
  useModrinthInfiniteSearch,
} from './client';
import { modrinthKeys } from './query-keys';

/** Ordered download-count tiers used by the insights distribution. */
export const DOWNLOAD_TIERS = ['upto100', 'upto1k', 'upto10k', 'upto100k', 'upto1m', 'upto10m', 'over10m'] as const;
/** Valid download tier key. */
export type DownloadTierKey = (typeof DOWNLOAD_TIERS)[number];

/** Modrinth facet groups matching each download tier. */
export const DOWNLOAD_TIER_FACETS: Record<DownloadTierKey, string[][]> = {
  upto100: [['downloads < 100']],
  upto1k: [['downloads >= 100'], ['downloads < 1000']],
  upto10k: [['downloads >= 1000'], ['downloads < 10000']],
  upto100k: [['downloads >= 10000'], ['downloads < 100000']],
  upto1m: [['downloads >= 100000'], ['downloads < 1000000']],
  upto10m: [['downloads >= 1000000'], ['downloads < 10000000']],
  over10m: [['downloads >= 10000000']],
};

/** Project count and catalog share for one download tier. */
export interface DownloadTierItem {
  key: DownloadTierKey;
  count: number | null;
  sharePercent: number | null;
}

/**
 * Count projects and catalog shares across download tiers.
 *
 * @param projectType - Project type filter, or `'all'`.
 */
export function useModrinthDownloadTiers(projectType: ProjectTypeFilter) {
  const typeFacet = getProjectTypeFacet(projectType);
  const totalKey = projectType === 'all' ? modrinthKeys.count.total() : modrinthKeys.count.projectType(projectType);

  const totalQuery = useModrinthCountQuery(totalKey, [typeFacet], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const queries = useQueries({
    queries: DOWNLOAD_TIERS.map((tier) => ({
      queryKey: modrinthKeys.count.downloadTier(projectType, tier),
      queryFn: () => fetchModrinthFacetCount([typeFacet, ...DOWNLOAD_TIER_FACETS[tier]]),
      staleTime: CACHE_TTL.FIFTEEN_MINUTES,
    })),
  });

  const totalCount = totalQuery.data?.total_hits ?? null;
  const isLoading = totalQuery.isLoading || queries.some((query) => query.isLoading);
  const error = totalQuery.error ?? queries.find((query) => query.error)?.error ?? null;

  const items: DownloadTierItem[] = DOWNLOAD_TIERS.map((tier, index) => {
    const count = queries[index]?.data?.total_hits ?? null;
    return {
      key: tier,
      count,
      sharePercent: totalCount !== null && totalCount > 0 && count !== null ? (count / totalCount) * 100 : null,
    };
  });

  return {
    totalCount,
    items,
    isLoading,
    error,
  };
}

/**
 * Paginate projects inside one download tier, sorted by downloads.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param tier - Download tier to list, or null to disable the query.
 */
export function useModrinthDownloadTierProjects(projectType: ProjectTypeFilter, tier: DownloadTierKey | null) {
  const typeFacet = getProjectTypeFacet(projectType);
  const facets = tier ? [typeFacet, ...DOWNLOAD_TIER_FACETS[tier]] : [];

  return useModrinthInfiniteSearch({
    queryKey: modrinthKeys.downloadTierProjects(projectType, tier ?? 'none'),
    facets,
    enabled: tier !== null,
  });
}
