import { type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query';

import { BASE_URL } from '@/constants/constants';
import { createApiClient } from '@/lib/api-client';
import type { SearchResults } from '@/types/modrinth';
import type { BaseProjectType, ModrinthSearchParams, ProjectTypeFilter } from '@/types/types';

import { modrinthKeys } from './query-keys';

export const CACHE_TTL = {
  TEN_MINUTES: 10 * 60 * 1000,
  FIFTEEN_MINUTES: 15 * 60 * 1000,
  ONE_HOUR: 60 * 60 * 1000,
  FOREVER: Infinity,
} as const;

export const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// Server listings (`minecraft_java_server`) are intentionally excluded from every
// aggregate. Modrinth indexes servers as projects, but they describe hosted servers
// rather than downloadable projects, so they would skew loader, version, and
// publication-time metrics.
export const BASE_PROJECT_TYPES: readonly BaseProjectType[] = [
  'mod',
  'modpack',
  'resourcepack',
  'shader',
  'plugin',
  'datapack',
] as const;
export const BASE_PROJECT_TYPE_FACET = BASE_PROJECT_TYPES.map((type) => `project_type:${type}`);
export const PROJECT_TYPE_FILTERS: readonly ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];

// Resource packs and data packs mostly target "minecraft" itself, so they add
// noise to loader-level breakdowns.
export const LOADER_PROJECT_TYPES = BASE_PROJECT_TYPES.filter((type) => type !== 'resourcepack' && type !== 'datapack');

export const { fetcher: modrinthFetcher, useApiQuery: useModrinthQuery } = createApiClient({
  baseUrl: BASE_URL,
  defaultStaleTime: CACHE_TTL.ONE_HOUR,
});

export function buildModrinthSearchUrl({
  query,
  projectType,
  index,
  offset,
  limit,
  loader,
  gameVersion,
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

  const typeFacet = projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
  const facets = [typeFacet];
  if (loader) {
    facets.push([`categories:${loader}`]);
  }
  if (gameVersion) {
    facets.push([`versions:${gameVersion}`]);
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
    queryKey: modrinthKeys.hourlyBucket(offsetSeconds),
    queryFn: () => getHourlyUnixBucket(Date.now(), offsetSeconds),
    staleTime: CACHE_TTL.ONE_HOUR,
  });
}
