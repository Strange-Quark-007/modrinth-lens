import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getPositiveDiffMs } from '@/lib/utils';
import type { Project, ProjectResult, SearchResults, Version } from '@/types/modrinth';
import type {
  ProjectTypeApprovalDelayItem,
  ProjectTypeFilter,
  PublicationDelayBuckets,
  PublicationTrackerItem,
} from '@/types/types';

import { buildModrinthSearchUrl, CACHE_TTL, modrinthFetcher } from './client';
import { modrinthKeys } from './query-keys';
import { useModrinthEarliestVersions, useModrinthProjects } from './useProjects';

const SEARCH_PAGE_SIZE = 100;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function getPercentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) {
    return null;
  }
  const index = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[index] ?? null;
}

/**
 * Map an approval delay in milliseconds to its publication-time bucket.
 *
 * @param ms - Non-negative approval delay in milliseconds.
 */
export function getDelayBucketKey(ms: number): keyof PublicationDelayBuckets {
  if (ms < ONE_DAY_MS) {
    return 'under1d';
  }
  if (ms < 7 * ONE_DAY_MS) {
    return 'oneTo7d';
  }
  if (ms < 30 * ONE_DAY_MS) {
    return 'sevenTo30d';
  }
  if (ms < 90 * ONE_DAY_MS) {
    return 'thirtyTo90d';
  }
  if (ms < 180 * ONE_DAY_MS) {
    return 'ninetyTo180d';
  }
  return 'over180d';
}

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
    buckets[getDelayBucketKey(ms)] += 1;
  }

  return buckets;
}

/** Aggregated metrics derived from a publication tracker sample. */
export interface PublicationTrackerMetrics {
  items: PublicationTrackerItem[];
  medianMs: number | null;
  p90Ms: number | null;
  minMs: number | null;
  maxMs: number | null;
  minItem: PublicationTrackerItem | null;
  maxItem: PublicationTrackerItem | null;
  buckets: PublicationDelayBuckets;
  sampleSize: number;
}

/**
 * Compute approval-delay metrics for a sample of recent search hits.
 *
 * @param hits - Recent project search results.
 * @param projects - Full project records matching `hits`.
 * @param earliestVersionByProjectId - Earliest version per project ID.
 */
export function computePublicationTrackerMetrics(
  hits: ProjectResult[],
  projects: Project[],
  earliestVersionByProjectId: Map<string, Version>
): PublicationTrackerMetrics {
  const byId = new Map<string, Project>();
  for (const project of projects) {
    byId.set(project.id, project);
  }

  const items: PublicationTrackerItem[] = hits.map((hit) => {
    const project = byId.get(hit.project_id);
    const earliestVersion = earliestVersionByProjectId.get(hit.project_id);
    const approvalDelayMs = getPositiveDiffMs(earliestVersion?.date_published, project?.approved);
    return { hit, project, approvalDelayMs };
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

  const itemsByApproved = [...items].sort((a, b) => {
    const aTime = a.project?.approved ? new Date(a.project.approved).getTime() : 0;
    const bTime = b.project?.approved ? new Date(b.project.approved).getTime() : 0;
    return bTime - aTime;
  });

  return {
    items: itemsByApproved,
    medianMs: getPercentile(validDelays, 0.5),
    p90Ms: getPercentile(validDelays, 0.9),
    minMs: validDelays.length > 0 ? validDelays[0] : null,
    maxMs: validDelays.length > 0 ? validDelays[validDelays.length - 1] : null,
    minItem,
    maxItem,
    buckets: bucketDelays(validDelays),
    sampleSize: validDelays.length,
  };
}

/**
 * Sample recent projects and measure time from first upload to approval.
 *
 * @param limit - Number of recent projects to sample.
 * @param projectType - Project type filter, or `'all'`.
 */
export function useModrinthPublicationTracker(limit = 20, projectType: ProjectTypeFilter = 'all') {
  const pageCount = Math.max(1, Math.ceil(limit / SEARCH_PAGE_SIZE));
  const searchQueries = useQueries({
    queries: Array.from({ length: pageCount }, (_, pageIndex) => {
      const offset = pageIndex * SEARCH_PAGE_SIZE;
      const params = {
        query: '',
        projectType,
        index: 'newest' as const,
        offset,
        limit: Math.min(SEARCH_PAGE_SIZE, limit - offset),
      };
      return {
        queryKey: modrinthKeys.search(params),
        queryFn: () => modrinthFetcher<SearchResults>(buildModrinthSearchUrl(params)),
        staleTime: CACHE_TTL.ONE_HOUR,
      };
    }),
  });

  // Search caps at 100 hits per request, so a 200 sample spans two pages.
  const hits = useMemo(() => {
    const seen = new Set<string>();
    const items: ProjectResult[] = [];
    for (const query of searchQueries) {
      for (const hit of query.data?.hits ?? []) {
        if (!seen.has(hit.project_id)) {
          seen.add(hit.project_id);
          items.push(hit);
        }
      }
    }
    return items.slice(0, limit);
  }, [searchQueries, limit]);

  const projectIds = useMemo(() => hits.map((h) => h.project_id), [hits]);
  const projectsQuery = useModrinthProjects(projectIds);
  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const earliestVersionsQuery = useModrinthEarliestVersions(projects);

  const computed = useMemo(
    () => computePublicationTrackerMetrics(hits, projects, earliestVersionsQuery.earliestByProjectId),
    [hits, projects, earliestVersionsQuery.earliestByProjectId]
  );

  const isLoading =
    searchQueries.some((query) => query.isLoading) ||
    (projectIds.length > 0 && projectsQuery.isLoading) ||
    earliestVersionsQuery.isLoading;
  const error =
    searchQueries.find((query) => query.error)?.error ?? projectsQuery.error ?? earliestVersionsQuery.error ?? null;
  const dataUpdatedAt = Math.max(...searchQueries.map((query) => query.dataUpdatedAt), projectsQuery.dataUpdatedAt);

  return {
    ...computed,
    isLoading,
    error,
    dataUpdatedAt,
  };
}

/**
 * Measure median and p90 approval delay for each downloadable project type.
 *
 * @param limit - Number of recent projects sampled per project type.
 */
export function useModrinthApprovalDelayByType(limit = 50) {
  const mod = useModrinthPublicationTracker(limit, 'mod');
  const modpack = useModrinthPublicationTracker(limit, 'modpack');
  const resourcepack = useModrinthPublicationTracker(limit, 'resourcepack');
  const shader = useModrinthPublicationTracker(limit, 'shader');
  const plugin = useModrinthPublicationTracker(limit, 'plugin');
  const datapack = useModrinthPublicationTracker(limit, 'datapack');

  const trackers = [
    { type: 'mod', tracker: mod },
    { type: 'modpack', tracker: modpack },
    { type: 'resourcepack', tracker: resourcepack },
    { type: 'shader', tracker: shader },
    { type: 'plugin', tracker: plugin },
    { type: 'datapack', tracker: datapack },
  ] as const;

  const items: ProjectTypeApprovalDelayItem[] = trackers.map(({ type, tracker }) => ({
    type,
    medianMs: tracker.medianMs,
    p90Ms: tracker.p90Ms,
    sampleSize: tracker.sampleSize,
    requestedSampleSize: limit,
    isLoading: tracker.isLoading,
  }));

  const isLoading = trackers.some(({ tracker }) => tracker.isLoading);
  const error = trackers.find(({ tracker }) => tracker.error)?.tracker.error ?? null;
  const dataUpdatedAt = Math.max(...trackers.map(({ tracker }) => tracker.dataUpdatedAt));

  return {
    items,
    isLoading,
    error,
    dataUpdatedAt,
  };
}
