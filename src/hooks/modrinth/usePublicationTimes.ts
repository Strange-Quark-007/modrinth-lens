import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type {
  ApprovalDelayApiResponse,
  ApprovalTrendsApiResponse,
  BucketProjectRow,
  BucketProjectsApiResponse,
  CreationVsApprovalApiResponse,
  PublicationSummaryProject,
  PublicationTimesApiResponse,
  TrendGranularityParam,
} from '@/db/types';
import { getPositiveDiffMs } from '@/lib/utils';
import type { Project, ProjectResult, SearchResults, Version } from '@/types/modrinth';
import type {
  BaseProjectType,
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

const EMPTY_BUCKETS: PublicationDelayBuckets = {
  under1d: 0,
  oneTo7d: 0,
  sevenTo30d: 0,
  thirtyTo90d: 0,
  ninetyTo180d: 0,
  over180d: 0,
};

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
  const buckets: PublicationDelayBuckets = { ...EMPTY_BUCKETS };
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
 * Sample recent projects live from Modrinth and measure time from first upload to approval.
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

async function fetchInsightsJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

function toTrackerItem(row: PublicationSummaryProject | BucketProjectRow): PublicationTrackerItem {
  const projectType = ('project_type' in row ? row.project_type : 'mod') as BaseProjectType;
  const projectTypes = 'project_types' in row ? (row.project_types as BaseProjectType[]) : [projectType];

  return {
    hit: {
      project_id: row.project_id,
      slug: row.slug,
      title: row.title,
      project_type: projectType,
      all_project_types: projectTypes,
    } as ProjectResult,
    project: undefined,
    approvalDelayMs: row.approval_delay_ms,
  };
}

/**
 * Sample recent projects from the Neon approval cache and measure time from first upload to approval.
 *
 * @param limit - Number of recent projects to sample.
 * @param projectType - Project type filter, or `'all'`.
 */
export function useInsightsPublicationTimes(
  limit = 500,
  projectType: ProjectTypeFilter = 'all',
  days: number | 'all' = 'all'
) {
  const params = new URLSearchParams({
    type: projectType,
    limit: String(limit),
    days: String(days),
  });

  const query = useQuery<PublicationTimesApiResponse>({
    queryKey: modrinthKeys.publicationTimes(projectType, limit, days),
    queryFn: () => fetchInsightsJson<PublicationTimesApiResponse>(`/api/insights/publication-times?${params}`),
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const minItem = useMemo(() => (query.data?.minItem ? toTrackerItem(query.data.minItem) : null), [query.data]);
  const maxItem = useMemo(() => (query.data?.maxItem ? toTrackerItem(query.data.maxItem) : null), [query.data]);

  return {
    medianMs: query.data?.medianMs ?? null,
    p90Ms: query.data?.p90Ms ?? null,
    minMs: query.data?.minMs ?? null,
    maxMs: query.data?.maxMs ?? null,
    minItem,
    maxItem,
    buckets: query.data?.buckets ?? EMPTY_BUCKETS,
    bucketTypeCounts: query.data?.bucketTypeCounts ?? {},
    sampleSize: query.data?.sampleSize ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    dataUpdatedAt: query.data?.dataUpdatedAt ?? query.dataUpdatedAt,
  };
}

/**
 * Lazily fetch individual projects inside a clicked publication-delay bucket.
 */
export function useInsightsPublicationBucket(
  limit: number,
  projectType: ProjectTypeFilter,
  bucket: keyof PublicationDelayBuckets | null,
  days: number | 'all' = 'all'
) {
  const params = new URLSearchParams({
    type: projectType,
    limit: String(limit),
    days: String(days),
    bucket: bucket ?? '',
  });

  const query = useQuery<BucketProjectsApiResponse>({
    queryKey: modrinthKeys.publicationBucket(projectType, limit, days, bucket ?? ''),
    queryFn: () => fetchInsightsJson<BucketProjectsApiResponse>(`/api/insights/publication-times/bucket?${params}`),
    enabled: bucket !== null,
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const entries = useMemo(
    () =>
      (query.data?.items ?? []).map((row) => ({
        item: toTrackerItem(row),
        delayMs: row.approval_delay_ms,
      })),
    [query.data?.items]
  );

  return {
    entries,
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * Measure median and p90 approval delay for each downloadable project type from the Neon cache.
 *
 * @param limit - Number of recent projects sampled per project type.
 */
export function useInsightsApprovalDelayByType(limit = 500, days: number | 'all' = 'all') {
  const params = new URLSearchParams({
    limit: String(limit),
    days: String(days),
  });

  const query = useQuery<ApprovalDelayApiResponse>({
    queryKey: modrinthKeys.approvalDelay(limit, days),
    queryFn: () => fetchInsightsJson<ApprovalDelayApiResponse>(`/api/insights/approval-delay?${params}`),
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  const items: ProjectTypeApprovalDelayItem[] = useMemo(
    () =>
      (query.data?.items ?? []).map((item) => ({
        type: item.type as BaseProjectType,
        medianMs: item.medianMs,
        p90Ms: item.p90Ms,
        sampleSize: item.sampleSize,
        requestedSampleSize: item.requestedSampleSize,
        isLoading: query.isLoading,
      })),
    [query.data?.items, query.isLoading]
  );

  return {
    items,
    isLoading: query.isLoading,
    error: query.error,
    dataUpdatedAt: query.data?.dataUpdatedAt ?? query.dataUpdatedAt,
  };
}

/**
 * Fetch daily approved project counts and median delays from the Neon cache.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param days - Number of trailing UTC days to aggregate.
 */
export function useInsightsApprovalTrends(
  projectType: ProjectTypeFilter = 'all',
  days: number | 'all' = 30,
  granularity: TrendGranularityParam = 'auto'
) {
  const params = new URLSearchParams({
    type: projectType,
    days: String(days),
    granularity,
  });

  const query = useQuery<ApprovalTrendsApiResponse>({
    queryKey: modrinthKeys.approvalTrends(projectType, days, granularity),
    queryFn: () => fetchInsightsJson<ApprovalTrendsApiResponse>(`/api/insights/approval-trends?${params}`),
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  return {
    points: query.data?.points ?? [],
    granularity: query.data?.granularity ?? 'day',
    coverageStart: query.data?.coverageStart ?? null,
    coverageBucket: query.data?.coverageBucket ?? null,
    totalApproved: query.data?.totalApproved ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    dataUpdatedAt: query.data?.dataUpdatedAt ?? query.dataUpdatedAt,
  };
}

/**
 * Fetch daily/weekly created vs approved project counts and cache coverage cutoff from Neon.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param days - Number of trailing UTC days (7–180).
 */
export function useInsightsCreationVsApproval(
  projectType: ProjectTypeFilter = 'all',
  days: number | 'all' = 30,
  granularity: TrendGranularityParam = 'auto'
) {
  const params = new URLSearchParams({
    type: projectType,
    days: String(days),
    granularity,
  });

  const query = useQuery<CreationVsApprovalApiResponse>({
    queryKey: modrinthKeys.creationVsApproval(projectType, days, granularity),
    queryFn: () => fetchInsightsJson<CreationVsApprovalApiResponse>(`/api/insights/creation-vs-approval?${params}`),
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });

  return {
    points: query.data?.points ?? [],
    granularity: query.data?.granularity ?? 'day',
    coverageStart: query.data?.coverageStart ?? null,
    coverageBucket: query.data?.coverageBucket ?? null,
    totalCreated: query.data?.totalCreated ?? 0,
    totalApproved: query.data?.totalApproved ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    dataUpdatedAt: query.data?.dataUpdatedAt ?? query.dataUpdatedAt,
  };
}
