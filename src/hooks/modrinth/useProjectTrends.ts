import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { BaseProjectType, ProjectTypeFilter } from '@/types/types';

import {
  BASE_PROJECT_TYPES,
  CACHE_TTL,
  fetchModrinthFacetCount,
  getHourlyUnixBucket,
  getProjectTypeFacet,
  useModrinthCountQuery,
  useModrinthInfiniteSearch,
} from './client';
import { modrinthKeys } from './query-keys';

/** Activity recency buckets used by the insights activity section. */
export type ActivityBucketKey = 'last30d' | 'oneTo3m' | 'threeTo6m' | 'sixTo12m' | 'oneTo2y' | 'over2y';

/** Creation-trend time ranges. */
export type CreationRange = '6m' | '1y' | '2y' | '3y' | '5y' | 'all';

/** One point in a creation-trend chart. */
export interface CreationTrendPoint {
  key: string;
  label: string;
  count: number;
  isCurrent: boolean;
}

/** Count and share for one facet bucket. */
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

/** Query hourly-floored Unix timestamps for the activity bucket boundaries. */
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

/**
 * Count projects by last-modified recency bucket for a project type.
 *
 * @param projectType - Project type filter, or `'all'`.
 */
export function useModrinthActivityBreakdown(projectType: ProjectTypeFilter) {
  const { data: buckets } = useActivityBuckets();

  const typeFacet = getProjectTypeFacet(projectType);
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
      queryFn: () => fetchModrinthFacetCount([typeFacet, ...def.facets]),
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

/**
 * Lazily fetch activity-bucket counts broken down across every downloadable project type.
 *
 * @param enabled - Only runs when `true` (e.g., table view under `All`).
 */
export function useModrinthActivityMatrix(enabled: boolean) {
  const { data: buckets } = useActivityBuckets();
  const pairs = useMemo(
    () => ACTIVITY_BUCKET_KEYS.flatMap((bucket) => BASE_PROJECT_TYPES.map((type) => ({ bucket, type }))),
    []
  );

  const queries = useQueries({
    queries: pairs.map(({ bucket, type }) => ({
      queryKey: modrinthKeys.count.activity(type, bucket, buckets?.t30d ?? 0),
      queryFn: () => fetchModrinthFacetCount([[`project_type:${type}`], ...getActivityBucketFacets(bucket, buckets!)]),
      staleTime: CACHE_TTL.FIFTEEN_MINUTES,
      enabled: enabled && Boolean(buckets),
    })),
  });

  const byBucket = useMemo(() => {
    const map = {} as Record<ActivityBucketKey, Partial<Record<BaseProjectType, number | null>>>;
    for (const bucket of ACTIVITY_BUCKET_KEYS) {
      map[bucket] = {};
    }
    pairs.forEach(({ bucket, type }, idx) => {
      map[bucket][type] = queries[idx]?.data?.total_hits ?? null;
    });
    return map;
  }, [pairs, queries]);

  return {
    byBucket,
    isLoading: enabled && (!buckets || queries.some((q) => q.isLoading)),
  };
}

/**
 * Paginate projects in one activity recency bucket, sorted by downloads.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param bucket - Activity bucket to list, or null to disable the query.
 */
export function useModrinthActivityBucketProjects(projectType: ProjectTypeFilter, bucket: ActivityBucketKey | null) {
  const { data: buckets } = useActivityBuckets();
  const typeFacet = getProjectTypeFacet(projectType);
  const facets = bucket && buckets ? [typeFacet, ...getActivityBucketFacets(bucket, buckets)] : [];

  return useModrinthInfiniteSearch({
    queryKey: modrinthKeys.activityBucketProjects(projectType, bucket ?? 'none'),
    facets,
    enabled: bucket !== null && Boolean(buckets),
  });
}

/** One period in a creation-trend breakdown. */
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

function toPeriod(key: string, label: string, start: Date, end: Date, isCurrent: boolean): CreationPeriod {
  return {
    key,
    label,
    startSec: Math.floor(start.getTime() / 1000),
    endSec: Math.floor(end.getTime() / 1000),
    isCurrent,
  };
}

function buildCreationPeriods(year: number, month: number, range: CreationRange): CreationPeriod[] {
  if (range === '6m' || range === '1y') {
    const count = range === '6m' ? 6 : 12;
    const periods: CreationPeriod[] = [];
    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const start = new Date(Date.UTC(year, month - offset, 1));
      const end = new Date(Date.UTC(year, month - offset + 1, 1));
      const sy = start.getUTCFullYear();
      const sm = start.getUTCMonth();
      periods.push(
        toPeriod(
          `${sy}-${String(sm + 1).padStart(2, '0')}`,
          `${SHORT_MONTHS[sm]} ${String(sy).slice(-2)}`,
          start,
          end,
          offset === 0
        )
      );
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
      periods.push(
        toPeriod(`${qYear}-Q${qIndex + 1}`, `Q${qIndex + 1} ${String(qYear).slice(-2)}`, start, end, offset === 0)
      );
    }
    return periods;
  }

  const startYear = range === '3y' ? year - 2 : range === '5y' ? year - 4 : 2020;
  const periods: CreationPeriod[] = [];
  for (let y = startYear; y <= year; y += 1) {
    const start = new Date(Date.UTC(y, 0, 1));
    const end = new Date(Date.UTC(y + 1, 0, 1));
    periods.push(toPeriod(String(y), String(y), start, end, y === year));
  }
  return periods;
}

/**
 * Build creation-trend periods for a selected time range.
 *
 * @param range - Relative or full-history range.
 */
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

/**
 * Count projects created per period for a project type and range.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param range - Relative or full-history range.
 */
export function useModrinthCreationTrend(projectType: ProjectTypeFilter, range: CreationRange) {
  const periods = useCreationPeriods(range);

  const typeFacet = getProjectTypeFacet(projectType);
  const enabled = periods.length > 0;

  const queries = useQueries({
    queries: periods.map((period) => ({
      queryKey: modrinthKeys.count.creation(projectType, period.key),
      queryFn: () =>
        fetchModrinthFacetCount([
          typeFacet,
          [`created_timestamp >= ${period.startSec}`],
          [`created_timestamp < ${period.endSec}`],
        ]),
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
