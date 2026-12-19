import { type QueryKey, useInfiniteQuery, useQuery, type UseQueryOptions } from '@tanstack/react-query';

import { BASE_URL } from '@/constants/constants';
import { ApiError, createApiClient } from '@/lib/api-client';
import type { SearchResults } from '@/types/modrinth';
import type { BaseProjectType, ModrinthSearchParams, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import { modrinthKeys } from './query-keys';

/** Shared TanStack Query cache lifetimes for Modrinth requests. */
export const CACHE_TTL = {
  TEN_MINUTES: 10 * 60 * 1000,
  FIFTEEN_MINUTES: 15 * 60 * 1000,
  ONE_HOUR: 60 * 60 * 1000,
  FOREVER: Infinity,
} as const;

// Server listings (`minecraft_java_server`) are intentionally excluded from every
// aggregate. Modrinth indexes servers as projects, but they describe hosted servers
// rather than downloadable projects, so they would skew loader, version, and
// publication-time metrics.
/** Downloadable project types included in every catalog aggregate. */
export const BASE_PROJECT_TYPES: readonly BaseProjectType[] = [
  'mod',
  'modpack',
  'resourcepack',
  'shader',
  'plugin',
  'datapack',
] as const;

/** OR-facet matching every downloadable project type. */
export const BASE_PROJECT_TYPE_FACET = BASE_PROJECT_TYPES.map((type) => `project_type:${type}`);

/** Project type filter values including the "all" option. */
export const PROJECT_TYPE_FILTERS: readonly ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];

// Resource packs and data packs mostly target "minecraft" itself, so they add
// noise to loader-level breakdowns.
/** Project types that have meaningful mod-loader breakdowns. */
export const LOADER_PROJECT_TYPES = BASE_PROJECT_TYPES.filter((type) => type !== 'resourcepack' && type !== 'datapack');

/** Shared Modrinth JSON fetcher and query hook from the API client factory. */
export const { fetcher: modrinthFetcher, useApiQuery: useModrinthQuery } = createApiClient({
  baseUrl: BASE_URL,
  defaultStaleTime: CACHE_TTL.ONE_HOUR,
});

/**
 * Build the facet array for a project type filter.
 *
 * @param projectType - Selected project type or `'all'`.
 * @returns Facet matching all downloadable types, or just the selected type.
 */
export function getProjectTypeFacet(projectType: ProjectTypeFilter): string[] {
  return projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
}

/**
 * Retry Modrinth queries except for 404 responses.
 *
 * @param failureCount - Number of failed attempts so far.
 * @param error - Error from the last attempt.
 */
export function retryUnlessNotFound(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError && error.status === 404) {
    return false;
  }
  return failureCount < 3;
}

/**
 * Build a Modrinth `/v2/search` URL from explorer-style search parameters.
 *
 * @param params - Query, filters, facets, sorting, and pagination.
 */
export function buildModrinthSearchUrl({
  query,
  projectType,
  index,
  offset,
  limit,
  loaders,
  categories,
  excludeCategories,
  gameVersions,
  environment,
  openSource,
  facets: extraFacets,
}: ModrinthSearchParams): string {
  const params = new URLSearchParams({
    index,
    offset: String(offset),
    limit: String(limit),
  });

  const trimmed = query.trim();
  if (trimmed) {
    params.set('query', trimmed);
  }

  const facets = [getProjectTypeFacet(projectType)];
  if (loaders && loaders.length > 0) {
    facets.push(loaders.map((item) => `categories:${item}`));
  }
  if (categories && categories.length > 0) {
    facets.push(categories.map((cat) => `categories:${cat}`));
  }
  if (excludeCategories && excludeCategories.length > 0) {
    for (const cat of excludeCategories) {
      facets.push([`categories!=${cat}`]);
    }
  }
  if (gameVersions && gameVersions.length > 0) {
    facets.push(gameVersions.map((v) => `versions:${v}`));
  }
  if (environment === 'client') {
    facets.push([`client_side:required`]);
  } else if (environment === 'server') {
    facets.push([`server_side:required`]);
  } else if (environment === 'client-only') {
    facets.push([`client_side:required`], [`server_side:unsupported`]);
  } else if (environment === 'server-only') {
    facets.push([`server_side:required`], [`client_side:unsupported`]);
  }
  if (openSource === 'open') {
    facets.push([`open_source:true`]);
  } else if (openSource === 'closed') {
    facets.push([`open_source:false`]);
  }
  if (extraFacets && extraFacets.length > 0) {
    facets.push(...extraFacets);
  }
  params.set('facets', JSON.stringify(facets));

  return `/v2/search?${params.toString()}`;
}

/**
 * Build a `/v2/search` URL that returns only `total_hits` for the given facets.
 *
 * @param facets - AND-groups of OR-facets.
 */
export function buildModrinthFacetCountUrl(facets?: string[][]): string {
  const params = new URLSearchParams({ limit: '0' });
  if (facets && facets.length > 0) {
    params.set('facets', JSON.stringify(facets));
  }
  return `/v2/search?${params.toString()}`;
}

/**
 * Fetch the `total_hits` search response for a facet combination.
 *
 * @param facets - AND-groups of OR-facets.
 */
export function fetchModrinthFacetCount(facets?: string[][]): Promise<SearchResults | null> {
  return modrinthFetcher<SearchResults>(buildModrinthFacetCountUrl(facets));
}

/**
 * Query the total-hit count for a facet combination.
 *
 * @param queryKey - TanStack Query key.
 * @param facets - AND-groups of OR-facets.
 * @param options - Query options.
 */
export function useModrinthCountQuery<TQueryKey extends QueryKey = QueryKey>(
  queryKey: TQueryKey,
  facets?: string[][],
  options?: Omit<UseQueryOptions<SearchResults | null, Error, SearchResults | null, TQueryKey>, 'queryKey' | 'queryFn'>
) {
  return useModrinthQuery<SearchResults, Error, TQueryKey>(queryKey, buildModrinthFacetCountUrl(facets), options);
}

interface InfiniteSearchOptions {
  queryKey: QueryKey;
  facets: string[][];
  index?: SearchSortIndex;
  pageSize?: number;
  enabled?: boolean;
  staleTime?: number;
}

const INFINITE_SEARCH_PAGE_SIZE = 100;

/**
 * Paginate a Modrinth search query and expose pages via TanStack `useInfiniteQuery`.
 *
 * @param options - Query key, facets, sort index, page size, and cache settings.
 */
export function useModrinthInfiniteSearch({
  queryKey,
  facets,
  index = 'downloads',
  pageSize = INFINITE_SEARCH_PAGE_SIZE,
  enabled = true,
  staleTime = CACHE_TTL.FIFTEEN_MINUTES,
}: InfiniteSearchOptions) {
  return useInfiniteQuery({
    queryKey,
    enabled,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        index,
        limit: String(pageSize),
        offset: String(pageParam),
        facets: JSON.stringify(facets),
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
    staleTime,
  });
}

/**
 * Floor a timestamp to the current hourly bucket in Unix seconds.
 *
 * @param nowMs - Current time in milliseconds.
 * @param offsetSeconds - Seconds subtracted from the bucket start.
 */
export function getHourlyUnixBucket(nowMs: number, offsetSeconds = 0): number {
  const nowHours = Math.floor(nowMs / CACHE_TTL.ONE_HOUR);
  return nowHours * 3600 - offsetSeconds;
}

/**
 * Query the stable Unix-second timestamp for the current hour bucket.
 *
 * @param offsetSeconds - Seconds subtracted from the bucket start.
 */
export function useHourlyTimestampBucket(offsetSeconds = 0) {
  return useQuery<number>({
    queryKey: modrinthKeys.hourlyBucket(offsetSeconds),
    queryFn: () => getHourlyUnixBucket(Date.now(), offsetSeconds),
    staleTime: CACHE_TTL.ONE_HOUR,
  });
}
