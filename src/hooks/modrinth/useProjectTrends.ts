import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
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
import { modrinthKeys } from './query-keys';

export type ActivityBucketKey = 'last30d' | 'oneTo3m' | 'threeTo6m' | 'sixTo12m' | 'oneTo2y' | 'over2y';
export type CreationRange = '6m' | '1y' | '2y' | '3y' | '5y' | 'all';

export interface CreationTrendPoint {
  key: string;
  label: string;
  count: number;
  isCurrent: boolean;
}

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

interface ActivityBucketDef {
  key: ActivityBucketKey;
  facets: string[][];
}

const DAY_SECONDS = 24 * 3600;
const ACTIVITY_BUCKET_KEYS: ActivityBucketKey[] = ['last30d', 'oneTo3m', 'threeTo6m', 'sixTo12m', 'oneTo2y', 'over2y'];
const PROJECT_PAGE_SIZE = 100;

function getTypeFacet(projectType: ProjectTypeFilter): string[] {
  return projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
}

export function useActivityBuckets() {
  return useQuery<ActivityBuckets>({
    queryKey: modrinthKeys.activityBuckets(),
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
}

function getActivityBucketFacets(key: ActivityBucketKey, buckets: ActivityBuckets): string[][] {
  switch (key) {
    case 'last30d':
      return [[`modified_timestamp >= ${buckets.t30d}`]];
    case 'oneTo3m':
      return [[`modified_timestamp >= ${buckets.t90d}`], [`modified_timestamp < ${buckets.t30d}`]];
    case 'threeTo6m':
      return [[`modified_timestamp >= ${buckets.t180d}`], [`modified_timestamp < ${buckets.t90d}`]];
    case 'sixTo12m':
      return [[`modified_timestamp >= ${buckets.t365d}`], [`modified_timestamp < ${buckets.t180d}`]];
    case 'oneTo2y':
      return [[`modified_timestamp >= ${buckets.t730d}`], [`modified_timestamp < ${buckets.t365d}`]];
    case 'over2y':
      return [[`modified_timestamp < ${buckets.t730d}`]];
  }
}

export function useModrinthActivityBreakdown(projectType: ProjectTypeFilter) {
  const { data: buckets } = useActivityBuckets();

  const typeFacet = getTypeFacet(projectType);
  const enabled = Boolean(buckets);

  const totalQuery = useModrinthCountQuery(modrinthKeys.count.projectType(projectType), [typeFacet], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const bucketDefs: ActivityBucketDef[] = buckets
    ? ACTIVITY_BUCKET_KEYS.map((key) => ({ key, facets: getActivityBucketFacets(key, buckets) }))
    : [];

  const queries = useQueries({
    queries: bucketDefs.map((def) => ({
      queryKey: modrinthKeys.count.activity(projectType, def.key, buckets?.t30d ?? 0),
      queryFn: () => modrinthFetcher<SearchResults>(buildModrinthFacetCountUrl([typeFacet, ...def.facets])),
      staleTime: CACHE_TTL.FIFTEEN_MINUTES,
      enabled,
    })),
  });

  const totalCount = totalQuery.data?.total_hits ?? null;
  const isLoading = !enabled || totalQuery.isLoading || queries.some((q) => q.isLoading);
  const error = totalQuery.error ?? queries.find((q) => q.error)?.error ?? null;

  const items = useMemo<FacetBreakdownItem<ActivityBucketKey>[]>(() => {
    const keys = ACTIVITY_BUCKET_KEYS;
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

export function useModrinthActivityBucketProjects(projectType: ProjectTypeFilter, bucket: ActivityBucketKey | null) {
  const { data: buckets } = useActivityBuckets();
  const typeFacet = getTypeFacet(projectType);

  return useInfiniteQuery({
    queryKey: modrinthKeys.activityBucketProjects(projectType, bucket ?? 'none'),
    enabled: bucket !== null && Boolean(buckets),
    queryFn: async ({ pageParam }) => {
      if (!bucket || !buckets) {
        throw new Error('No activity bucket selected');
      }
      const params = new URLSearchParams({
        index: 'downloads',
        limit: String(PROJECT_PAGE_SIZE),
        offset: String(pageParam),
        facets: JSON.stringify([typeFacet, ...getActivityBucketFacets(bucket, buckets)]),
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

export interface CreationPeriod {
  key: string;
  label: string;
  startSec: number;
  endSec: number;
  isCurrent: boolean;
}

interface CurrentUtc {
  year: number;
  month: number;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function buildCreationPeriods(year: number, month: number, range: CreationRange): CreationPeriod[] {
  if (range === '6m' || range === '1y') {
    const count = range === '6m' ? 6 : 12;
    const periods: CreationPeriod[] = [];
    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const start = new Date(Date.UTC(year, month - offset, 1));
      const end = new Date(Date.UTC(year, month - offset + 1, 1));
      const sy = start.getUTCFullYear();
      const sm = start.getUTCMonth();
      periods.push({
        key: `${sy}-${String(sm + 1).padStart(2, '0')}`,
        label: `${SHORT_MONTHS[sm]} ${String(sy).slice(-2)}`,
        startSec: Math.floor(start.getTime() / 1000),
        endSec: Math.floor(end.getTime() / 1000),
        isCurrent: offset === 0,
      });
    }
    return periods;
  }

  if (range === '2y') {
    const currentQuarter = Math.floor(month / 3);
    const periods: CreationPeriod[] = [];
    for (let offset = 7; offset >= 0; offset -= 1) {
      const totalQuarters = year * 4 + currentQuarter - offset;
      const qYear = Math.floor(totalQuarters / 4);
      const qIndex = ((totalQuarters % 4) + 4) % 4;
      const start = new Date(Date.UTC(qYear, qIndex * 3, 1));
      const end = new Date(Date.UTC(qYear, (qIndex + 1) * 3, 1));
      periods.push({
        key: `${qYear}-Q${qIndex + 1}`,
        label: `Q${qIndex + 1} ${String(qYear).slice(-2)}`,
        startSec: Math.floor(start.getTime() / 1000),
        endSec: Math.floor(end.getTime() / 1000),
        isCurrent: offset === 0,
      });
    }
    return periods;
  }

  if (range === '3y' || range === '5y') {
    const count = range === '3y' ? 3 : 5;
    const periods: CreationPeriod[] = [];
    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const y = year - offset;
      const start = new Date(Date.UTC(y, 0, 1));
      const end = new Date(Date.UTC(y + 1, 0, 1));
      periods.push({
        key: String(y),
        label: String(y),
        startSec: Math.floor(start.getTime() / 1000),
        endSec: Math.floor(end.getTime() / 1000),
        isCurrent: y === year,
      });
    }
    return periods;
  }

  const startYear = 2020;
  const periods: CreationPeriod[] = [];
  for (let y = startYear; y <= year; y += 1) {
    const start = new Date(Date.UTC(y, 0, 1));
    const end = new Date(Date.UTC(y + 1, 0, 1));
    periods.push({
      key: String(y),
      label: String(y),
      startSec: Math.floor(start.getTime() / 1000),
      endSec: Math.floor(end.getTime() / 1000),
      isCurrent: y === year,
    });
  }
  return periods;
}

export function useCreationPeriods(range: CreationRange) {
  const { data: currentUtc } = useQuery<CurrentUtc>({
    queryKey: modrinthKeys.currentUtc(),
    queryFn: () => {
      const now = new Date();
      return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
    },
    staleTime: CACHE_TTL.ONE_HOUR,
  });

  return useMemo(
    () => (currentUtc ? buildCreationPeriods(currentUtc.year, currentUtc.month, range) : []),
    [currentUtc, range]
  );
}

export function useModrinthCreationTrend(projectType: ProjectTypeFilter, range: CreationRange) {
  const periods = useCreationPeriods(range);

  const typeFacet = getTypeFacet(projectType);
  const enabled = periods.length > 0;

  const queries = useQueries({
    queries: periods.map((period) => ({
      queryKey: modrinthKeys.count.creation(projectType, period.key),
      queryFn: () =>
        modrinthFetcher<SearchResults>(
          buildModrinthFacetCountUrl([
            typeFacet,
            [`created_timestamp >= ${period.startSec}`],
            [`created_timestamp < ${period.endSec}`],
          ])
        ),
      staleTime: period.isCurrent ? CACHE_TTL.FIFTEEN_MINUTES : CACHE_TTL.FOREVER,
      enabled,
    })),
  });

  const isLoading = !enabled || queries.some((q) => q.isLoading);
  const error = queries.find((q) => q.error)?.error ?? null;

  const { points, totalCount } = useMemo(() => {
    const list: CreationTrendPoint[] = periods.map((period, idx) => ({
      key: period.key,
      label: period.label,
      count: queries[idx]?.data?.total_hits ?? 0,
      isCurrent: period.isCurrent,
    }));

    const allLoaded = enabled && queries.every((q) => q.data?.total_hits !== undefined);
    const total = allLoaded ? list.reduce((sum, item) => sum + item.count, 0) : null;

    return { points: list, totalCount: total };
  }, [periods, queries, enabled]);

  return {
    points,
    totalCount,
    isLoading,
    error,
  };
}
