import { useQuery } from '@tanstack/react-query';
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
import type { ProjectResult } from '@/types/modrinth';
import type {
  BaseProjectType,
  ProjectTypeApprovalDelayItem,
  ProjectTypeFilter,
  PublicationDelayBuckets,
  PublicationTrackerItem,
} from '@/types/types';

import { CACHE_TTL } from './client';
import { modrinthKeys } from './query-keys';

const EMPTY_BUCKETS: PublicationDelayBuckets = {
  under1d: 0,
  oneTo7d: 0,
  sevenTo30d: 0,
  thirtyTo90d: 0,
  ninetyTo180d: 0,
  over180d: 0,
};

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
 * @param days - Approval-date window in days, or `'all'`.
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

/** Lazily fetch individual projects inside a clicked publication-delay bucket. */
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
 * @param days - Approval-date window in days, or `'all'`.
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
 * Fetch daily, weekly, or monthly approved project counts and median delays from the Neon cache.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param days - Number of trailing UTC days to aggregate, or `'all'`.
 * @param granularity - Requested interval granularity (`'auto' | 'day' | 'week' | 'month'`).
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
 * Fetch daily, weekly, or monthly created vs approved project counts and cache coverage cutoff from Neon.
 *
 * @param projectType - Project type filter, or `'all'`.
 * @param days - Number of trailing UTC days, or `'all'`.
 * @param granularity - Requested interval granularity (`'auto' | 'day' | 'week' | 'month'`).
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
