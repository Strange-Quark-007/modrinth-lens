import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getPositiveDiffMs } from '@/lib/utils';
import type { Project, SearchResults } from '@/types/modrinth';
import type {
  LoaderCountItem,
  LoaderProjectType,
  ProjectTypeCountItem,
  ProjectTypeFilter,
  PublicationDelayBuckets,
  PublicationTrackerItem,
} from '@/types/types';

import {
  BASE_PROJECT_TYPE_FACET,
  BASE_PROJECT_TYPES,
  buildModrinthFacetCountUrl,
  CACHE_TTL,
  getHourlyUnixBucket,
  modrinthFetcher,
  useModrinthCountQuery,
} from './client';
import { useModrinthEarliestVersions, useModrinthProjects, useModrinthSearch } from './useProjects';

function getPercentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) {
    return null;
  }
  const index = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[index] ?? null;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function bucketDelays(delays: number[]): PublicationDelayBuckets {
  const buckets: PublicationDelayBuckets = {
    under1d: 0,
    oneTo7d: 0,
    sevenTo30d: 0,
    thirtyTo90d: 0,
    ninetyTo180d: 0,
    over180d: 0,
  };

  for (const ms of delays) {
    if (ms < ONE_DAY_MS) {
      buckets.under1d += 1;
    } else if (ms < 7 * ONE_DAY_MS) {
      buckets.oneTo7d += 1;
    } else if (ms < 30 * ONE_DAY_MS) {
      buckets.sevenTo30d += 1;
    } else if (ms < 90 * ONE_DAY_MS) {
      buckets.thirtyTo90d += 1;
    } else if (ms < 180 * ONE_DAY_MS) {
      buckets.ninetyTo180d += 1;
    } else {
      buckets.over180d += 1;
    }
  }

  return buckets;
}

export function useModrinthPublicationTracker(limit = 20, projectType: ProjectTypeFilter = 'all') {
  const searchQuery = useModrinthSearch({
    query: '',
    projectType,
    index: 'newest',
    offset: 0,
    limit,
  });

  const hits = useMemo(() => searchQuery.data?.hits ?? [], [searchQuery.data]);
  const projectIds = useMemo(() => hits.map((h) => h.project_id), [hits]);
  const projectsQuery = useModrinthProjects(projectIds);
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const earliestVersionsQuery = useModrinthEarliestVersions(projects);

  const computed = useMemo(() => {
    const byId = new Map<string, Project>();
    for (const p of projects) {
      byId.set(p.id, p);
    }

    const items: Array<PublicationTrackerItem & { submissionDelayMs: number | null }> = hits.map((hit) => {
      const project = byId.get(hit.project_id);
      const earliestVersion = earliestVersionsQuery.earliestByProjectId.get(hit.project_id);
      const approvalDelayMs = getPositiveDiffMs(earliestVersion?.date_published, project?.approved);
      const submissionDelayMs = getPositiveDiffMs(project?.queued, project?.approved);
      return { hit, project, approvalDelayMs, submissionDelayMs };
    });

    const validDelays = items
      .map((item) => item.approvalDelayMs)
      .filter((ms): ms is number => ms !== null)
      .sort((a, b) => a - b);

    let minItem: PublicationTrackerItem | null = null;
    let maxItem: PublicationTrackerItem | null = null;
    for (const item of items) {
      if (item.approvalDelayMs === null) {
        continue;
      }
      if (!minItem || item.approvalDelayMs < (minItem.approvalDelayMs ?? Infinity)) {
        minItem = item;
      }
      if (!maxItem || item.approvalDelayMs > (maxItem.approvalDelayMs ?? -Infinity)) {
        maxItem = item;
      }
    }

    const submissionDelays = items
      .map((item) => item.submissionDelayMs)
      .filter((ms): ms is number => ms !== null)
      .sort((a, b) => a - b);

    const sortedByApproved = [...items].sort((a, b) => {
      const aTime = a.project?.approved ? new Date(a.project.approved).getTime() : 0;
      const bTime = b.project?.approved ? new Date(b.project.approved).getTime() : 0;
      return bTime - aTime;
    });

    return {
      items: sortedByApproved,
      medianMs: getPercentile(validDelays, 0.5),
      p90Ms: getPercentile(validDelays, 0.9),
      minMs: validDelays.length > 0 ? validDelays[0] : null,
      maxMs: validDelays.length > 0 ? validDelays[validDelays.length - 1] : null,
      minItem,
      maxItem,
      buckets: bucketDelays(validDelays),
      sampleSize: validDelays.length,
      submissionMedianMs: getPercentile(submissionDelays, 0.5),
      submissionP90Ms: getPercentile(submissionDelays, 0.9),
      submissionBuckets: bucketDelays(submissionDelays),
      submissionSampleSize: submissionDelays.length,
    };
  }, [hits, projects, earliestVersionsQuery.earliestByProjectId]);

  const isLoading =
    searchQuery.isLoading || (projectIds.length > 0 && projectsQuery.isLoading) || earliestVersionsQuery.isLoading;
  const error = searchQuery.error ?? projectsQuery.error ?? earliestVersionsQuery.error ?? null;
  const dataUpdatedAt = Math.max(searchQuery.dataUpdatedAt, projectsQuery.dataUpdatedAt);

  return {
    ...computed,
    isLoading,
    error,
    dataUpdatedAt,
  };
}

interface LifecycleBuckets {
  sevenDaysAgo: number;
  fourteenDaysAgo: number;
  thirtyDaysAgo: number;
  oneYearAgo: number;
}

export function useModrinthLifecycleCounts() {
  const { data: buckets } = useQuery<LifecycleBuckets>({
    queryKey: ['modrinth-lifecycle-buckets'],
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

  const totalQuery = useModrinthCountQuery(['modrinth-count', 'total'], [BASE_PROJECT_TYPE_FACET], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const weeklyQuery = useModrinthCountQuery(
    ['modrinth-count', 'weekly', sevenDaysAgo],
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${sevenDaysAgo}`]],
    countOptions
  );

  const prevWeekQuery = useModrinthCountQuery(
    ['modrinth-count', 'prev-week', fourteenDaysAgo, sevenDaysAgo],
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${fourteenDaysAgo}`], [`created_timestamp < ${sevenDaysAgo}`]],
    countOptions
  );

  const monthlyQuery = useModrinthCountQuery(
    ['modrinth-count', 'monthly', thirtyDaysAgo],
    [BASE_PROJECT_TYPE_FACET, [`created_timestamp >= ${thirtyDaysAgo}`]],
    countOptions
  );

  const inactiveQuery = useModrinthCountQuery(
    ['modrinth-count', 'inactive-1y', oneYearAgo],
    [BASE_PROJECT_TYPE_FACET, [`modified_timestamp <= ${oneYearAgo}`]],
    countOptions
  );

  const updatedLast30Query = useModrinthCountQuery(
    ['modrinth-count', 'updated-30d', thirtyDaysAgo],
    [BASE_PROJECT_TYPE_FACET, [`modified_timestamp >= ${thirtyDaysAgo}`]],
    countOptions
  );

  const totalProjects = totalQuery.data?.total_hits ?? null;
  const newThisWeek = weeklyQuery.data?.total_hits ?? null;
  const newPrevWeek = prevWeekQuery.data?.total_hits ?? null;
  const newThisMonth = monthlyQuery.data?.total_hits ?? null;
  const inactiveOneYear = inactiveQuery.data?.total_hits ?? null;
  const updatedLast30 = updatedLast30Query.data?.total_hits ?? null;

  const weeklyDelta = newThisWeek !== null && newPrevWeek !== null ? newThisWeek - newPrevWeek : null;
  const inactivePercent = totalProjects && inactiveOneYear !== null ? (inactiveOneYear / totalProjects) * 100 : null;
  const updatedLast30Percent = totalProjects && updatedLast30 !== null ? (updatedLast30 / totalProjects) * 100 : null;

  const queries = [totalQuery, weeklyQuery, prevWeekQuery, monthlyQuery, inactiveQuery, updatedLast30Query];
  const isLoading = queries.some((q) => q.isLoading);
  const error = queries.find((q) => q.error)?.error ?? null;
  const dataUpdatedAt = Math.max(...queries.map((q) => q.dataUpdatedAt));

  return {
    totalProjects,
    newThisWeek,
    weeklyDelta,
    newThisMonth,
    inactiveOneYear,
    inactivePercent,
    updatedLast30,
    updatedLast30Percent,
    isLoading,
    error,
    dataUpdatedAt,
  };
}

export function useModrinthProjectTypeCounts() {
  const totalQuery = useModrinthCountQuery(['modrinth-count', 'total'], [BASE_PROJECT_TYPE_FACET], {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const queries = useQueries({
    queries: BASE_PROJECT_TYPES.map((type) => ({
      queryKey: ['modrinth-count', 'project-type', type],
      queryFn: () => modrinthFetcher<SearchResults>(buildModrinthFacetCountUrl([[`project_type:${type}`]])),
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

export const LOADERS_BY_TYPE: Record<LoaderProjectType, readonly string[]> = {
  mod: ['fabric', 'forge', 'neoforge', 'quilt'],
  modpack: ['fabric', 'forge', 'neoforge', 'quilt'],
  plugin: ['paper', 'spigot', 'bukkit', 'folia', 'purpur', 'sponge'],
  shader: ['iris', 'optifine', 'vanilla'],
};

export const PLUGIN_PLATFORMS = ['bungeecord', 'geyser', 'velocity', 'waterfall'] as const;

export function useModrinthCategoryCounts(
  projectType: LoaderProjectType,
  categories: readonly string[],
  enabled = true
) {
  const totalTypeQuery = useModrinthCountQuery(
    ['modrinth-count', 'project-type', projectType],
    [[`project_type:${projectType}`]],
    { enabled }
  );

  const queries = useQueries({
    queries: categories.map((loader) => ({
      queryKey: ['modrinth-count', 'loader', projectType, loader],
      queryFn: () =>
        modrinthFetcher<SearchResults>(
          buildModrinthFacetCountUrl([[`project_type:${projectType}`], [`categories:${loader}`]])
        ),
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

export function useModrinthLoaderCounts(projectType: LoaderProjectType) {
  return useModrinthCategoryCounts(projectType, LOADERS_BY_TYPE[projectType]);
}
