import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  getLatestStableRelease,
  getRecentMajorReleases,
  getRecentReleaseSeries,
  isStableReleaseTag,
} from '@/lib/version-support';
import type { GameVersionTag } from '@/types/modrinth';
import type { ProjectTypeFilter, RecentVersionSupportItem } from '@/types/types';

import {
  BASE_PROJECT_TYPE_FACET,
  CACHE_TTL,
  fetchModrinthFacetCount,
  useHourlyTimestampBucket,
  useModrinthCountQuery,
  useModrinthQuery,
} from './client';
import { modrinthKeys } from './query-keys';

/**
 * Query game-version tags and derive the latest stable Minecraft release.
 */
export function useModrinthLatestGameVersion() {
  const query = useModrinthQuery<GameVersionTag[]>(modrinthKeys.gameVersions(), '/v2/tag/game_version');
  const latestRelease = useMemo(() => getLatestStableRelease(query.data), [query.data]);

  return {
    latestRelease,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    dataUpdatedAt: query.dataUpdatedAt,
  };
}

/**
 * Query all stable game-version tags, ordered newest-first.
 */
export function useModrinthGameVersionTags() {
  const query = useModrinthQuery<GameVersionTag[]>(modrinthKeys.gameVersions(), '/v2/tag/game_version');

  const releases = useMemo(
    () => [...(query.data ?? [])].filter(isStableReleaseTag).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    [query.data]
  );

  return {
    releases,
    isLoading: query.isLoading,
    error: query.error,
  };
}

/**
 * Query recent Minecraft release lines, newest first.
 *
 * Year-based patches stay grouped under their release line; legacy 1.x releases stay separate.
 *
 * @param count - Maximum number of releases to return.
 */
export function useMinecraftMajorReleases(count = 6) {
  const query = useModrinthQuery<GameVersionTag[]>(modrinthKeys.gameVersions(), '/v2/tag/game_version');
  const releases = useMemo(() => getRecentMajorReleases(query.data, count), [query.data, count]);

  return {
    releases,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
}

/**
 * Measure how many projects of a type support the latest stable release series.
 *
 * @param projectType - Project type to measure.
 * @param enabled - Whether the count queries may run.
 */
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
    modrinthKeys.versionSupport.supported(projectType, latestRelease?.series ?? '', seriesVersions),
    [[`project_type:${projectType}`], seriesVersions.map((v) => `versions:${v}`)],
    { enabled: queriesEnabled }
  );

  const totalQuery = useModrinthCountQuery(
    modrinthKeys.versionSupport.total(projectType),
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

/**
 * Measure support for the most recent release series among projects active in the last year.
 *
 * @param projectType - Project type to measure.
 * @param count - Number of recent series to include.
 */
export function useModrinthRecentVersionSupport(projectType: Exclude<ProjectTypeFilter, 'all'> = 'mod', count = 4) {
  const tagsQuery = useModrinthQuery<GameVersionTag[]>(modrinthKeys.gameVersions(), '/v2/tag/game_version');
  const recentSeries = useMemo(() => getRecentReleaseSeries(tagsQuery.data, count), [tagsQuery.data, count]);

  const { data: oneYearAgo } = useHourlyTimestampBucket(365 * 24 * 3600);
  const queriesEnabled = Boolean(oneYearAgo) && recentSeries.length > 0;

  const totalActiveQuery = useModrinthCountQuery(
    modrinthKeys.versionSupport.activeTotal(projectType, oneYearAgo ?? 0),
    [[`project_type:${projectType}`], [`modified_timestamp >= ${oneYearAgo ?? 0}`]],
    { enabled: queriesEnabled }
  );

  const supportedQueries = useQueries({
    queries: recentSeries.map((release) => ({
      queryKey: modrinthKeys.versionSupport.activeSupported(
        projectType,
        oneYearAgo ?? 0,
        release.series,
        release.seriesVersions
      ),
      queryFn: () =>
        fetchModrinthFacetCount([
          [`project_type:${projectType}`],
          [`modified_timestamp >= ${oneYearAgo ?? 0}`],
          release.seriesVersions.map((v) => `versions:${v}`),
        ]),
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

/**
 * Count projects that support the latest stable release series across all project types.
 */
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
    modrinthKeys.count.latestSupport(latestRelease?.series ?? '', seriesVersions),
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
