import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { CategoryTag, LoaderTag } from '@/types/modrinth';
import type { BaseProjectType, LoaderCountItem, ProjectTypeCountItem } from '@/types/types';

import {
  BASE_PROJECT_TYPE_FACET,
  BASE_PROJECT_TYPES,
  CACHE_TTL,
  fetchModrinthFacetCount,
  getHourlyUnixBucket,
  useModrinthCountQuery,
  useModrinthQuery,
} from './client';
import { modrinthKeys } from './query-keys';

interface OverviewTimeBuckets {
  sevenDaysAgo: number;
  fourteenDaysAgo: number;
  thirtyDaysAgo: number;
  oneYearAgo: number;
}

/**
 * Query catalog overview counts for the last week, month, and year.
 *
 * Bucket timestamps are floored to the current hour so query keys stay stable.
 */
export function useModrinthOverviewCounts() {
  const { data: buckets } = useQuery<OverviewTimeBuckets>({
    queryKey: modrinthKeys.overviewBuckets(),
    queryFn: () => {
      const now = Date.now();
      return {
        sevenDaysAgo: getHourlyUnixBucket(now, 7 * 24 * 3600),
        fourteenDaysAgo: getHourlyUnixBucket(now, 14 * 24 * 3600),
        thirtyDaysAgo: getHourlyUnixBucket(now, 30 * 24 * 3600),
        oneYearAgo: getHourlyUnixBucket(now, 365 * 24 * 3600),
      };
    },
    staleTime: CACHE_TTL.ONE_HOUR,
  });

  const enabled = Boolean(buckets);
  const sevenDaysAgo = buckets?.sevenDaysAgo ?? 0;
  const fourteenDaysAgo = buckets?.fourteenDaysAgo ?? 0;
  const thirtyDaysAgo = buckets?.thirtyDaysAgo ?? 0;
  const oneYearAgo = buckets?.oneYearAgo ?? 0;

  const countOptions = { staleTime: CACHE_TTL.FIFTEEN_MINUTES, enabled };

  const totalQuery = useModrinthCountQuery(modrinthKeys.count.total(), [BASE_PROJECT_TYPE_FACET], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const weeklyQuery = useModrinthCountQuery(
    modrinthKeys.count.weekly(sevenDaysAgo),
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${sevenDaysAgo}`]],
    countOptions
  );

  const prevWeekQuery = useModrinthCountQuery(
    modrinthKeys.count.prevWeek(fourteenDaysAgo, sevenDaysAgo),
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${fourteenDaysAgo}`], [`created_timestamp < ${sevenDaysAgo}`]],
    countOptions
  );

  const monthlyQuery = useModrinthCountQuery(
    modrinthKeys.count.monthly(thirtyDaysAgo),
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${thirtyDaysAgo}`]],
    countOptions
  );

  const activeOneYearQuery = useModrinthCountQuery(
    modrinthKeys.count.activeYear(oneYearAgo),
    [BASE_PROJECT_TYPE_FACET, [`modified_timestamp >= ${oneYearAgo}`]],
    countOptions
  );

  const updatedLast30Query = useModrinthCountQuery(
    modrinthKeys.count.updated30d(thirtyDaysAgo),
    [BASE_PROJECT_TYPE_FACET, [`modified_timestamp >= ${thirtyDaysAgo}`]],
    countOptions
  );

  const totalProjects = totalQuery.data?.total_hits ?? null;
  const newThisWeek = weeklyQuery.data?.total_hits ?? null;
  const newPrevWeek = prevWeekQuery.data?.total_hits ?? null;
  const newThisMonth = monthlyQuery.data?.total_hits ?? null;
  const activeOneYear = activeOneYearQuery.data?.total_hits ?? null;
  const updatedLast30 = updatedLast30Query.data?.total_hits ?? null;

  const weeklyDelta = newThisWeek !== null && newPrevWeek !== null ? newThisWeek - newPrevWeek : null;
  const updatedLast30Percent = activeOneYear && updatedLast30 !== null ? (updatedLast30 / activeOneYear) * 100 : null;

  const queries = [totalQuery, weeklyQuery, prevWeekQuery, monthlyQuery, activeOneYearQuery, updatedLast30Query];
  const isLoading = queries.some((q) => q.isLoading);
  const error = queries.find((q) => q.error)?.error ?? null;
  const dataUpdatedAt = Math.max(...queries.map((q) => q.dataUpdatedAt));

  return {
    totalProjects,
    activeOneYear,
    newThisWeek,
    newPrevWeek,
    weeklyDelta,
    newThisMonth,
    updatedLast30,
    updatedLast30Percent,
    isLoading,
    error,
    dataUpdatedAt,
  };
}

/**
 * Query project counts and catalog shares for each downloadable project type.
 */
export function useModrinthProjectTypeCounts() {
  const totalQuery = useModrinthCountQuery(modrinthKeys.count.total(), [BASE_PROJECT_TYPE_FACET], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const queries = useQueries({
    queries: BASE_PROJECT_TYPES.map((type) => ({
      queryKey: modrinthKeys.count.projectType(type),
      queryFn: () => fetchModrinthFacetCount([[`project_type:${type}`]]),
      staleTime: CACHE_TTL.ONE_HOUR,
    })),
  });

  const isLoading = totalQuery.isLoading || queries.some((q) => q.isLoading);
  const error = totalQuery.error ?? queries.find((q) => q.error)?.error ?? null;
  const dataUpdatedAt = Math.max(totalQuery.dataUpdatedAt, ...queries.map((q) => q.dataUpdatedAt));

  const totalCount = totalQuery.data?.total_hits ?? null;

  const { items, sumCount } = useMemo(() => {
    const raw = BASE_PROJECT_TYPES.map((type, idx) => ({
      type,
      count: queries[idx]?.data?.total_hits ?? null,
      isLoading: Boolean(queries[idx]?.isLoading),
    }));

    const allLoaded = raw.every((item) => item.count !== null);
    const sum = allLoaded ? raw.reduce((acc, item) => acc + (item.count ?? 0), 0) : null;

    const itemsWithShare: ProjectTypeCountItem[] = [...raw]
      .sort((a, b) => (b.count ?? -1) - (a.count ?? -1))
      .map((item) => ({
        ...item,
        sharePercent: totalCount && item.count !== null ? (item.count / totalCount) * 100 : null,
      }));

    return { items: itemsWithShare, sumCount: sum };
  }, [queries, totalCount]);

  return {
    items,
    totalCount,
    sumCount,
    isLoading,
    error,
    dataUpdatedAt,
  };
}

/**
 * Query per-category counts within a project type.
 *
 * @param projectType - Project type to break down.
 * @param categories - Category or loader names to count.
 * @param enabled - Whether the queries may run.
 */
export function useModrinthCategoryCounts(projectType: BaseProjectType, categories: readonly string[], enabled = true) {
  const totalTypeQuery = useModrinthCountQuery(
    modrinthKeys.count.projectType(projectType),
    [[`project_type:${projectType}`]],
    {
      enabled,
    }
  );

  const queries = useQueries({
    queries: categories.map((loader) => ({
      queryKey: modrinthKeys.count.loader(projectType, loader),
      queryFn: () => fetchModrinthFacetCount([[`project_type:${projectType}`], [`categories:${loader}`]]),
      staleTime: CACHE_TTL.ONE_HOUR,
      enabled,
    })),
  });

  const isLoading = enabled && (totalTypeQuery.isLoading || queries.some((q) => q.isLoading));
  const error = totalTypeQuery.error ?? queries.find((q) => q.error)?.error ?? null;
  const totalCount = totalTypeQuery.data?.total_hits ?? null;

  const items = useMemo<LoaderCountItem[]>(() => {
    const raw = categories.map((loader, idx) => ({
      loader,
      count: queries[idx]?.data?.total_hits ?? null,
      isLoading: Boolean(queries[idx]?.isLoading),
    }));

    return [...raw]
      .sort((a, b) => (b.count ?? -1) - (a.count ?? -1))
      .map((item) => ({
        ...item,
        sharePercent: totalCount && item.count !== null ? (item.count / totalCount) * 100 : null,
      }));
  }, [categories, queries, totalCount]);

  return {
    items,
    totalCount,
    isLoading,
    error,
  };
}

/** Query Modrinth loader tags with their supported project types. */
export function useModrinthLoaderTags() {
  return useModrinthQuery<LoaderTag[]>(modrinthKeys.loaderTags(), '/v2/tag/loader', {
    staleTime: CACHE_TTL.ONE_HOUR,
  });
}

/** Query Modrinth category tags with their supported project types. */
export function useModrinthCategoryTags() {
  return useModrinthQuery<CategoryTag[]>(modrinthKeys.categoryTags(), '/v2/tag/category', {
    staleTime: CACHE_TTL.ONE_HOUR,
  });
}
