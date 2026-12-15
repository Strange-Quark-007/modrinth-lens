import { useInfiniteQuery, useQueries } from '@tanstack/react-query';

import type { SearchResults } from '@/types/modrinth';
import type { ProjectTypeFilter } from '@/types/types';

import {
  BASE_PROJECT_TYPE_FACET,
  buildModrinthFacetCountUrl,
  CACHE_TTL,
  modrinthFetcher,
  useModrinthCountQuery,
} from './client';
import { modrinthKeys } from './query-keys';

export const DOWNLOAD_TIERS = ['upto100', 'upto1k', 'upto10k', 'upto100k', 'upto1m', 'upto10m', 'over10m'] as const;
export type DownloadTierKey = (typeof DOWNLOAD_TIERS)[number];

export const DOWNLOAD_TIER_FACETS: Record<DownloadTierKey, string[][]> = {
  upto100: [['downloads < 100']],
  upto1k: [['downloads >= 100'], ['downloads < 1000']],
  upto10k: [['downloads >= 1000'], ['downloads < 10000']],
  upto100k: [['downloads >= 10000'], ['downloads < 100000']],
  upto1m: [['downloads >= 100000'], ['downloads < 1000000']],
  upto10m: [['downloads >= 1000000'], ['downloads < 10000000']],
  over10m: [['downloads >= 10000000']],
};

const TIER_PAGE_SIZE = 100;

export interface DownloadTierItem {
  key: DownloadTierKey;
  count: number | null;
  sharePercent: number | null;
}

export function getDownloadTypeFacet(projectType: ProjectTypeFilter): string[] {
  return projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
}

export function useModrinthDownloadTiers(projectType: ProjectTypeFilter) {
  const typeFacet = getDownloadTypeFacet(projectType);
  const totalKey = projectType === 'all' ? modrinthKeys.count.total() : modrinthKeys.count.projectType(projectType);

  const totalQuery = useModrinthCountQuery(totalKey, [typeFacet], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const queries = useQueries({
    queries: DOWNLOAD_TIERS.map((tier) => ({
      queryKey: modrinthKeys.count.downloadTier(projectType, tier),
      queryFn: () =>
        modrinthFetcher<SearchResults>(buildModrinthFacetCountUrl([typeFacet, ...DOWNLOAD_TIER_FACETS[tier]])),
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

export function useModrinthDownloadTierProjects(projectType: ProjectTypeFilter, tier: DownloadTierKey | null) {
  const typeFacet = getDownloadTypeFacet(projectType);

  return useInfiniteQuery({
    queryKey: modrinthKeys.downloadTierProjects(projectType, tier ?? 'none'),
    enabled: tier !== null,
    queryFn: async ({ pageParam }) => {
      if (!tier) {
        throw new Error('No download tier selected');
      }
      const params = new URLSearchParams({
        index: 'downloads',
        limit: String(TIER_PAGE_SIZE),
        offset: String(pageParam),
        facets: JSON.stringify([typeFacet, ...DOWNLOAD_TIER_FACETS[tier]]),
      });
      const result = await modrinthFetcher<SearchResults>(`/v2/search?${params.toString()}`);
      if (!result) {
        throw new Error('Empty search response');
      }
      return result;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.hits.length, 0);
      return lastPage.hits.length > 0 && loaded < lastPage.total_hits ? loaded : undefined;
    },
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });
}
