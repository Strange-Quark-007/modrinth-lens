import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getLatestStableRelease, getRecentReleaseSeries, type LatestReleaseInfo } from '@/lib/version-support';
import type { GameVersionTag, SearchResults } from '@/types/modrinth';

import {
  BASE_PROJECT_TYPE_FACET,
  buildModrinthFacetCountUrl,
  CACHE_TTL,
  modrinthFetcher,
  type ProjectTypeFilter,
  useHourlyTimestampBucket,
  useModrinthCountQuery,
  useModrinthQuery,
} from './client';

export interface RecentVersionSupportItem {
  release: LatestReleaseInfo;
  supportedCount: number | null;
  totalCount: number | null;
  percent: number | null;
  isLoading: boolean;
  isError: boolean;
}

export function useModrinthLatestGameVersion() {
  const query = useModrinthQuery<GameVersionTag[]>(['modrinth-game-versions'], '/v2/tag/game_version');
  const latestRelease = useMemo(() => getLatestStableRelease(query.data), [query.data]);

  return {
    latestRelease,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    dataUpdatedAt: query.dataUpdatedAt,
  };
}

export function useModrinthGlobalVersionSupport(
  projectType: Exclude<ProjectTypeFilter, 'all'> = 'mod',
  enabled = true
) {
  const {
    latestRelease,
    isLoading: isVersionLoading,
    isError: isVersionError,
    dataUpdatedAt: versionUpdatedAt,
  } = useModrinthLatestGameVersion();

  const seriesVersions = latestRelease?.seriesVersions ?? [];
  const queriesEnabled = enabled && Boolean(latestRelease) && seriesVersions.length > 0;

  const supportedQuery = useModrinthCountQuery(
    ['modrinth-version-support', projectType, 'supported', latestRelease?.series ?? '', seriesVersions],
    [[`project_type:${projectType}`], seriesVersions.map((v) => `versions:${v}`)],
    { enabled: queriesEnabled }
  );

  const totalQuery = useModrinthCountQuery(
    ['modrinth-version-support', projectType, 'total'],
    [[`project_type:${projectType}`]],
    { enabled: queriesEnabled }
  );

  const supportedCount = supportedQuery.data?.total_hits ?? null;
  const totalCount = totalQuery.data?.total_hits ?? null;
  const percent =
    supportedCount !== null && totalCount !== null && totalCount > 0 ? (supportedCount / totalCount) * 100 : null;

  const isLoading = isVersionLoading || (queriesEnabled && (supportedQuery.isLoading || totalQuery.isLoading));
  const hasError = isVersionError || supportedQuery.isError || totalQuery.isError;
  const dataUpdatedAt = Math.max(versionUpdatedAt, supportedQuery.dataUpdatedAt, totalQuery.dataUpdatedAt);

  return {
    latestRelease,
    supportedCount,
    totalCount,
    percent,
    isLoading,
    isAvailable: !hasError && Boolean(latestRelease) && percent !== null,
    dataUpdatedAt,
  };
}

export function useModrinthRecentVersionSupport(projectType: Exclude<ProjectTypeFilter, 'all'> = 'mod', count = 4) {
  const tagsQuery = useModrinthQuery<GameVersionTag[]>(['modrinth-game-versions'], '/v2/tag/game_version');
  const recentSeries = useMemo(() => getRecentReleaseSeries(tagsQuery.data, count), [tagsQuery.data, count]);

  const { data: oneYearAgo } = useHourlyTimestampBucket(365 * 24 * 3600);
  const queriesEnabled = Boolean(oneYearAgo) && recentSeries.length > 0;

  const totalActiveQuery = useModrinthCountQuery(
    ['modrinth-version-support-active', projectType, 'total', oneYearAgo ?? 0],
    [[`project_type:${projectType}`], [`modified_timestamp >= ${oneYearAgo ?? 0}`]],
    { enabled: queriesEnabled }
  );

  const supportedQueries = useQueries({
    queries: recentSeries.map((release) => ({
      queryKey: [
        'modrinth-version-support-active',
        projectType,
        'supported',
        oneYearAgo ?? 0,
        release.series,
        release.seriesVersions,
      ],
      queryFn: () =>
        modrinthFetcher<SearchResults>(
          buildModrinthFacetCountUrl([
            [`project_type:${projectType}`],
            [`modified_timestamp >= ${oneYearAgo ?? 0}`],
            release.seriesVersions.map((v) => `versions:${v}`),
          ])
        ),
      staleTime: CACHE_TTL.ONE_HOUR,
      enabled: queriesEnabled,
    })),
  });

  const totalCount = totalActiveQuery.data?.total_hits ?? null;

  const items = useMemo<RecentVersionSupportItem[]>(
    () =>
      recentSeries.map((release, idx) => {
        const query = supportedQueries[idx];
        const supportedCount = query?.data?.total_hits ?? null;
        const percent =
          supportedCount !== null && totalCount !== null && totalCount > 0 ? (supportedCount / totalCount) * 100 : null;

        return {
          release,
          supportedCount,
          totalCount,
          percent,
          isLoading: Boolean(query?.isLoading) || totalActiveQuery.isLoading,
          isError: Boolean(query?.isError),
        };
      }),
    [recentSeries, supportedQueries, totalCount, totalActiveQuery.isLoading]
  );

  const isLoading =
    tagsQuery.isLoading ||
    (queriesEnabled && (totalActiveQuery.isLoading || supportedQueries.some((q) => q.isLoading)));
  const hasError = tagsQuery.isError || totalActiveQuery.isError;
  const dataUpdatedAt = Math.max(
    tagsQuery.dataUpdatedAt,
    totalActiveQuery.dataUpdatedAt,
    ...supportedQueries.map((q) => q.dataUpdatedAt)
  );

  return {
    items,
    totalCount,
    isLoading,
    isAvailable: !hasError && recentSeries.length > 0,
    dataUpdatedAt,
  };
}

export function useModrinthLatestReleaseSupport() {
  const {
    latestRelease,
    isLoading: isVersionLoading,
    isError: isVersionError,
    error: versionError,
    dataUpdatedAt: versionUpdatedAt,
  } = useModrinthLatestGameVersion();

  const seriesVersions = latestRelease?.seriesVersions ?? [];
  const enabled = seriesVersions.length > 0;

  const supportQuery = useModrinthCountQuery(
    ['modrinth-count', 'latest-support', latestRelease?.series ?? '', seriesVersions],
    [BASE_PROJECT_TYPE_FACET, seriesVersions.map((version) => `versions:${version}`)],
    { enabled }
  );

  return {
    latestRelease,
    supportedCount: supportQuery.data?.total_hits ?? null,
    isLoading: isVersionLoading || (enabled && supportQuery.isLoading),
    error: isVersionError ? versionError : supportQuery.error,
    dataUpdatedAt: Math.max(versionUpdatedAt, supportQuery.dataUpdatedAt),
  };
}
