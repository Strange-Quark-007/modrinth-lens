import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { SearchResults } from '@/types/modrinth';
import type { ProjectTypeFilter } from '@/types/types';

import {
  BASE_PROJECT_TYPE_FACET,
  buildModrinthFacetCountUrl,
  CACHE_TTL,
  getHourlyUnixBucket,
  modrinthFetcher,
  useModrinthCountQuery,
} from './client';

export type ActivityBucketKey = 'last30d' | 'oneTo3m' | 'threeTo6m' | 'sixTo12m' | 'oneTo2y' | 'over2y';

export interface FacetBreakdownItem<K extends string> {
  key: K;
  count: number | null;
  sharePercent: number | null;
}

interface ActivityBuckets {
  t30d: number;
  t90d: number;
  t180d: number;
  t365d: number;
  t730d: number;
}

const DAY_SECONDS = 24 * 3600;

function getTypeFacet(projectType: ProjectTypeFilter): string[] {
  return projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
}

export function useModrinthActivityBreakdown(projectType: ProjectTypeFilter) {
  const { data: buckets } = useQuery<ActivityBuckets>({
    queryKey: ['modrinth-activity-buckets'],
    queryFn: () => {
      const now = Date.now();
      return {
        t30d: getHourlyUnixBucket(now, 30 * DAY_SECONDS),
        t90d: getHourlyUnixBucket(now, 90 * DAY_SECONDS),
        t180d: getHourlyUnixBucket(now, 180 * DAY_SECONDS),
        t365d: getHourlyUnixBucket(now, 365 * DAY_SECONDS),
        t730d: getHourlyUnixBucket(now, 730 * DAY_SECONDS),
      };
    },
    staleTime: CACHE_TTL.ONE_HOUR,
  });

  const typeFacet = getTypeFacet(projectType);
  const enabled = Boolean(buckets);

  const totalQuery = useModrinthCountQuery(['modrinth-count', 'project-type', projectType], [typeFacet], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const bucketDefs: Array<{ key: ActivityBucketKey; facets: string[][] }> = buckets
    ? [
        { key: 'last30d', facets: [typeFacet, [`modified_timestamp >= ${buckets.t30d}`]] },
        {
          key: 'oneTo3m',
          facets: [typeFacet, [`modified_timestamp >= ${buckets.t90d}`], [`modified_timestamp < ${buckets.t30d}`]],
        },
        {
          key: 'threeTo6m',
          facets: [typeFacet, [`modified_timestamp >= ${buckets.t180d}`], [`modified_timestamp < ${buckets.t90d}`]],
        },
        {
          key: 'sixTo12m',
          facets: [typeFacet, [`modified_timestamp >= ${buckets.t365d}`], [`modified_timestamp < ${buckets.t180d}`]],
        },
        {
          key: 'oneTo2y',
          facets: [typeFacet, [`modified_timestamp >= ${buckets.t730d}`], [`modified_timestamp < ${buckets.t365d}`]],
        },
        { key: 'over2y', facets: [typeFacet, [`modified_timestamp < ${buckets.t730d}`]] },
      ]
    : [];

  const queries = useQueries({
    queries: bucketDefs.map((def) => ({
      queryKey: ['modrinth-count', 'activity', projectType, def.key, buckets?.t30d ?? 0],
      queryFn: () => modrinthFetcher<SearchResults>(buildModrinthFacetCountUrl(def.facets)),
      staleTime: CACHE_TTL.FIFTEEN_MINUTES,
      enabled,
    })),
  });

  const totalCount = totalQuery.data?.total_hits ?? null;
  const isLoading = !enabled || totalQuery.isLoading || queries.some((q) => q.isLoading);
  const error = totalQuery.error ?? queries.find((q) => q.error)?.error ?? null;

  const items = useMemo<FacetBreakdownItem<ActivityBucketKey>[]>(() => {
    const keys: ActivityBucketKey[] = ['last30d', 'oneTo3m', 'threeTo6m', 'sixTo12m', 'oneTo2y', 'over2y'];
    return keys.map((key, idx) => {
      const count = queries[idx]?.data?.total_hits ?? null;
      const sharePercent = totalCount && count !== null ? (count / totalCount) * 100 : null;
      return { key, count, sharePercent };
    });
  }, [queries, totalCount]);

  return {
    items,
    totalCount,
    isLoading,
    error,
  };
}
