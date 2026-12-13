import { type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query';

import { BASE_URL } from '@/constants/constants';
import { createApiClient } from '@/hooks/useApi';
import type { SearchProjectsData, SearchResults } from '@/types/modrinth';

export const CACHE_TTL = {
  TEN_MINUTES: 10 * 60 * 1000,
  FIFTEEN_MINUTES: 15 * 60 * 1000,
  ONE_HOUR: 60 * 60 * 1000,
  FOREVER: Infinity,
} as const;

export const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export type ProjectTypeFilter = 'all' | 'mod' | 'modpack' | 'resourcepack' | 'shader' | 'plugin' | 'datapack';
export type SearchSortIndex = NonNullable<NonNullable<SearchProjectsData['query']>['index']>;

export interface ModrinthSearchParams {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  offset: number;
  limit: number;
}

export const BASE_PROJECT_TYPES = ['mod', 'modpack', 'resourcepack', 'shader', 'plugin', 'datapack'] as const;
export type BaseProjectType = (typeof BASE_PROJECT_TYPES)[number];
export const BASE_PROJECT_TYPE_FACET = BASE_PROJECT_TYPES.map((type) => `project_type:${type}`);

export const { fetcher: modrinthFetcher, useApiQuery: useModrinthQuery } = createApiClient({
  baseUrl: BASE_URL,
  defaultStaleTime: CACHE_TTL.ONE_HOUR,
});

export function buildModrinthSearchUrl({ query, projectType, index, offset, limit }: ModrinthSearchParams): string {
  const params = new URLSearchParams({
    index,
    offset: String(offset),
    limit: String(limit),
  });

  const trimmed = query.trim();
  if (trimmed) {
    params.set('query', trimmed);
  }

  const typeFacet = projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
  params.set('facets', JSON.stringify([typeFacet]));

  return `/v2/search?${params.toString()}`;
}

export function buildModrinthFacetCountUrl(facets?: string[][]): string {
  const params = new URLSearchParams({ limit: '0' });
  if (facets && facets.length > 0) {
    params.set('facets', JSON.stringify(facets));
  }
  return `/v2/search?${params.toString()}`;
}

export function useModrinthCountQuery<TQueryKey extends QueryKey = QueryKey>(
  queryKey: TQueryKey,
  facets?: string[][],
  options?: Omit<UseQueryOptions<SearchResults | null, Error, SearchResults | null, TQueryKey>, 'queryKey' | 'queryFn'>
) {
  return useModrinthQuery<SearchResults, Error, TQueryKey>(queryKey, buildModrinthFacetCountUrl(facets), options);
}

export function getHourlyUnixBucket(nowMs: number, offsetSeconds = 0): number {
  const nowHours = Math.floor(nowMs / CACHE_TTL.ONE_HOUR);
  return nowHours * 3600 - offsetSeconds;
}

export function useHourlyTimestampBucket(offsetSeconds = 0) {
  return useQuery<number>({
    queryKey: ['modrinth-hourly-bucket', offsetSeconds],
    queryFn: () => getHourlyUnixBucket(Date.now(), offsetSeconds),
    staleTime: CACHE_TTL.ONE_HOUR,
  });
}
