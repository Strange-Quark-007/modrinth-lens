import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetcher, useApiQuery } from '@/hooks/useApi';
import { getLatestStableRelease, getRecentReleaseSeries, type LatestReleaseInfo } from '@/lib/version-support';
import type {
  GameVersionTag,
  Project,
  ProjectResult,
  SearchProjectsData,
  SearchResults,
  Statistics,
  User,
  Version,
} from '@/types/modrinth';

export type ProjectTypeFilter = 'all' | 'mod' | 'modpack' | 'resourcepack' | 'shader' | 'plugin' | 'datapack';
export type SearchSortIndex = NonNullable<NonNullable<SearchProjectsData['query']>['index']>;

export interface ModrinthSearchParams {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  offset: number;
  limit: number;
}

const BASE_PROJECT_TYPES = ['mod', 'modpack', 'resourcepack', 'shader', 'plugin', 'datapack'] as const;
const BASE_PROJECT_TYPE_FACET = BASE_PROJECT_TYPES.map((type) => `project_type:${type}`);

function buildSearchEndpoint({ query, projectType, index, offset, limit }: ModrinthSearchParams): string {
  const params = new URLSearchParams({
    index,
    offset: String(offset),
    limit: String(limit),
  });

  const trimmed = query.trim();
  if (trimmed) {
    params.set('query', trimmed);
  }

  const typeFacet = projectType === 'all' ? BASE_PROJECT_TYPE_FACET : [`project_type:${projectType}`];
  params.set('facets', JSON.stringify([typeFacet]));

  return `/v2/search?${params.toString()}`;
}

/**
 * Query Modrinth's `/v2/search` endpoint with typed filters and pagination.
 */
export function useModrinthSearch(params: ModrinthSearchParams) {
  const endpoint = buildSearchEndpoint(params);
  return useApiQuery<SearchResults>(['modrinth-search', params], endpoint, {
    placeholderData: (prev) => prev,
  });
}

export function useModrinthProjects(projectIds: string[]) {
  const sortedIds = [...projectIds].sort();
  const params = new URLSearchParams({
    ids: JSON.stringify(sortedIds),
  });

  return useApiQuery<Project[]>(['modrinth-projects', sortedIds], `/v2/projects?${params.toString()}`, {
    enabled: sortedIds.length > 0,
  });
}

export function useModrinthStatistics() {
  return useApiQuery<Statistics>(['modrinth-statistics'], '/v2/statistics', {
    staleTime: 15 * 60 * 1000,
  });
}

export interface PublicationTrackerItem {
  hit: ProjectResult;
  project: Project | undefined;
  approvalDelayMs: number | null;
}

function getPercentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) {
    return null;
  }
  const index = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[index] ?? null;
}

export function useModrinthPublicationTracker(limit = 20) {
  const searchQuery = useModrinthSearch({
    query: '',
    projectType: 'all',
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

    const items: PublicationTrackerItem[] = hits.map((hit) => {
      const project = byId.get(hit.project_id);
      const earliestVersion = earliestVersionsQuery.earliestByProjectId.get(hit.project_id);
      let approvalDelayMs: number | null = null;
      if (earliestVersion?.date_published && project?.approved) {
        const diff = new Date(project.approved).getTime() - new Date(earliestVersion.date_published).getTime();
        if (!Number.isNaN(diff) && diff > 0) {
          approvalDelayMs = diff;
        }
      }
      return { hit, project, approvalDelayMs };
    });

    const validDelays = items
      .map((item) => item.approvalDelayMs)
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
      sampleSize: validDelays.length,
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

function getHourlyUnixBucket(nowMs: number, offsetSeconds: number): number {
  const nowHours = Math.floor(nowMs / (1000 * 60 * 60));
  return nowHours * 3600 - offsetSeconds;
}

function buildCountEndpoint(facets?: string[][]): string {
  const params = new URLSearchParams({ limit: '0' });
  params.set('facets', JSON.stringify([BASE_PROJECT_TYPE_FACET, ...(facets ?? [])]));
  return `/v2/search?${params.toString()}`;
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
    staleTime: 60 * 60 * 1000,
  });

  const enabled = Boolean(buckets);
  const sevenDaysAgo = buckets?.sevenDaysAgo ?? 0;
  const fourteenDaysAgo = buckets?.fourteenDaysAgo ?? 0;
  const thirtyDaysAgo = buckets?.thirtyDaysAgo ?? 0;
  const oneYearAgo = buckets?.oneYearAgo ?? 0;

  const countQueryOptions = { staleTime: 15 * 60 * 1000, enabled };

  const totalQuery = useApiQuery<SearchResults>(['modrinth-count', 'total'], buildCountEndpoint(), {
    staleTime: 15 * 60 * 1000,
  });

  const weeklyQuery = useApiQuery<SearchResults>(
    ['modrinth-count', 'weekly', sevenDaysAgo],
    buildCountEndpoint([[`created_timestamp >= ${sevenDaysAgo}`]]),
    countQueryOptions
  );

  const prevWeekQuery = useApiQuery<SearchResults>(
    ['modrinth-count', 'prev-week', fourteenDaysAgo, sevenDaysAgo],
    buildCountEndpoint([[`created_timestamp >= ${fourteenDaysAgo}`], [`created_timestamp < ${sevenDaysAgo}`]]),
    countQueryOptions
  );

  const monthlyQuery = useApiQuery<SearchResults>(
    ['modrinth-count', 'monthly', thirtyDaysAgo],
    buildCountEndpoint([[`created_timestamp >= ${thirtyDaysAgo}`]]),
    countQueryOptions
  );

  const inactiveQuery = useApiQuery<SearchResults>(
    ['modrinth-count', 'inactive-1y', oneYearAgo],
    buildCountEndpoint([[`modified_timestamp <= ${oneYearAgo}`]]),
    countQueryOptions
  );

  const updatedLast30Query = useApiQuery<SearchResults>(
    ['modrinth-count', 'updated-30d', thirtyDaysAgo],
    buildCountEndpoint([[`modified_timestamp >= ${thirtyDaysAgo}`]]),
    countQueryOptions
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

export function useModrinthUser(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useApiQuery<User>(['modrinth-user', trimmed], `/v2/user/${encodeURIComponent(trimmed)}`, {
    enabled: trimmed.length > 0,
  });
}

export function useModrinthUserProjects(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useApiQuery<Project[]>(
    ['modrinth-user-projects', trimmed],
    `/v2/user/${encodeURIComponent(trimmed)}/projects`,
    {
      enabled: trimmed.length > 0,
    }
  );
}

export function useModrinthEarliestVersions(projects: Project[]) {
  const versionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const project of projects) {
      const firstId = project.versions[0];
      if (firstId) {
        ids.add(firstId);
      }
    }
    return Array.from(ids).sort();
  }, [projects]);

  const query = useQuery<Version[]>({
    queryKey: ['modrinth-earliest-versions', versionIds],
    enabled: versionIds.length > 0,
    staleTime: Infinity,
    queryFn: async () => {
      const chunkSize = 50;
      const chunks: string[][] = [];
      for (let i = 0; i < versionIds.length; i += chunkSize) {
        chunks.push(versionIds.slice(i, i + chunkSize));
      }
      const results = await Promise.all(
        chunks.map((chunk) => fetcher<Version[]>(`/v2/versions?ids=${encodeURIComponent(JSON.stringify(chunk))}`))
      );
      return results.flatMap((batch) => batch ?? []);
    },
  });

  const earliestByProjectId = useMemo(() => {
    const map = new Map<string, Version>();
    for (const version of query.data ?? []) {
      map.set(version.project_id, version);
    }
    return map;
  }, [query.data]);

  return {
    earliestByProjectId,
    isLoading: versionIds.length > 0 && query.isLoading,
    error: query.error,
  };
}

export function useModrinthProjectVersions(idOrSlug: string, enabled = true) {
  const trimmed = idOrSlug.trim();
  return useApiQuery<Version[]>(
    ['modrinth-project-versions', trimmed],
    `/v2/project/${encodeURIComponent(trimmed)}/version`,
    {
      enabled: enabled && trimmed.length > 0,
      staleTime: 10 * 60 * 1000,
    }
  );
}

export interface TopProjectShare {
  id: string;
  title: string;
  downloads: number;
  sharePercent: number;
}

const ONE_HOUR_MS = 60 * 60 * 1000;

export function useModrinthLatestGameVersion() {
  const query = useApiQuery<GameVersionTag[]>(['modrinth-game-versions'], '/v2/tag/game_version', {
    staleTime: ONE_HOUR_MS,
  });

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

  const supportedQuery = useApiQuery<SearchResults>(
    ['modrinth-version-support', projectType, 'supported', latestRelease?.series ?? '', seriesVersions],
    buildCountEndpoint([[`project_type:${projectType}`], seriesVersions.map((v) => `versions:${v}`)]),
    {
      staleTime: ONE_HOUR_MS,
      enabled: queriesEnabled,
    }
  );

  const totalQuery = useApiQuery<SearchResults>(
    ['modrinth-version-support', projectType, 'total'],
    buildCountEndpoint([[`project_type:${projectType}`]]),
    {
      staleTime: ONE_HOUR_MS,
      enabled: queriesEnabled,
    }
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

export interface RecentVersionSupportItem {
  release: LatestReleaseInfo;
  supportedCount: number | null;
  totalCount: number | null;
  percent: number | null;
  isLoading: boolean;
  isError: boolean;
}

export function useModrinthRecentVersionSupport(projectType: Exclude<ProjectTypeFilter, 'all'> = 'mod', count = 4) {
  const tagsQuery = useApiQuery<GameVersionTag[]>(['modrinth-game-versions'], '/v2/tag/game_version', {
    staleTime: ONE_HOUR_MS,
  });

  const recentSeries = useMemo(() => getRecentReleaseSeries(tagsQuery.data, count), [tagsQuery.data, count]);

  const { data: oneYearAgo } = useQuery<number>({
    queryKey: ['modrinth-active-1y-bucket'],
    queryFn: () => getHourlyUnixBucket(Date.now(), 365 * 24 * 3600),
    staleTime: ONE_HOUR_MS,
  });

  const queriesEnabled = Boolean(oneYearAgo) && recentSeries.length > 0;

  const totalActiveQuery = useApiQuery<SearchResults>(
    ['modrinth-version-support-active', projectType, 'total', oneYearAgo ?? 0],
    buildCountEndpoint([[`project_type:${projectType}`], [`modified_timestamp >= ${oneYearAgo ?? 0}`]]),
    {
      staleTime: ONE_HOUR_MS,
      enabled: queriesEnabled,
    }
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
        fetcher<SearchResults>(
          buildCountEndpoint([
            [`project_type:${projectType}`],
            [`modified_timestamp >= ${oneYearAgo ?? 0}`],
            release.seriesVersions.map((v) => `versions:${v}`),
          ])
        ),
      staleTime: ONE_HOUR_MS,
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

  const supportQuery = useApiQuery<SearchResults>(
    ['modrinth-count', 'latest-support', latestRelease?.series ?? '', seriesVersions],
    buildCountEndpoint([seriesVersions.map((version) => `versions:${version}`)]),
    {
      staleTime: ONE_HOUR_MS,
      enabled,
    }
  );

  return {
    latestRelease,
    supportedCount: supportQuery.data?.total_hits ?? null,
    isLoading: isVersionLoading || (enabled && supportQuery.isLoading),
    error: isVersionError ? versionError : supportQuery.error,
    dataUpdatedAt: Math.max(versionUpdatedAt, supportQuery.dataUpdatedAt),
  };
}

export interface UserPortfolioStats {
  totalProjects: number;
  totalDownloads: number;
  totalVersions: number;
  avgDownloads: number;
  topProjects: TopProjectShare[];
  topSharePercent: number | null;
  activeCount: number;
  inactiveCount: number;
  archivedCount: number;
  activePercent: number | null;
  openSourceCount: number;
  openSourcePercent: number | null;
  topLicense: string | null;
  lastUpdatedAt: string | null;
  typeCounts: Record<string, number>;
}

export const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function isProjectInactive(project: Project, nowMs?: number): boolean {
  if (nowMs === undefined) {
    return false;
  }
  const updatedMs = new Date(project.updated).getTime();
  return !Number.isNaN(updatedMs) && updatedMs < nowMs - ONE_YEAR_MS;
}

export function useModrinthUserPortfolio(idOrUsername: string) {
  const userQuery = useModrinthUser(idOrUsername);
  const projectsQuery = useModrinthUserProjects(idOrUsername);
  const { data: nowMs } = useQuery({
    queryKey: ['client-now-hourly'],
    queryFn: () => Math.floor(Date.now() / (1000 * 60 * 60)) * 1000 * 60 * 60,
    staleTime: 60 * 60 * 1000,
  });

  const stats = useMemo<UserPortfolioStats>(() => {
    const projects = projectsQuery.data ?? [];
    const totalProjects = projects.length;
    let totalDownloads = 0;
    let totalVersions = 0;
    let activeCount = 0;
    let inactiveCount = 0;
    let archivedCount = 0;
    let openSourceCount = 0;
    let lastUpdatedMs = 0;
    let lastUpdatedAt: string | null = null;

    const licenseCounts = new Map<string, number>();
    const typeCounts: Record<string, number> = {};
    const cutoffMs = (nowMs ?? 0) - ONE_YEAR_MS;

    for (const project of projects) {
      totalDownloads += project.downloads;
      totalVersions += project.versions.length;

      if (project.source_url?.trim()) {
        openSourceCount += 1;
      }

      const rawLicenseId = project.license?.id?.trim();
      if (rawLicenseId) {
        const licenseId =
          rawLicenseId === 'LicenseRef-All-Rights-Reserved' ? 'ARR' : rawLicenseId.replace(/^LicenseRef-/, '');
        licenseCounts.set(licenseId, (licenseCounts.get(licenseId) ?? 0) + 1);
      }

      if (project.status === 'archived') {
        archivedCount += 1;
      }

      const updatedMs = new Date(project.updated).getTime();
      if (!Number.isNaN(updatedMs)) {
        if (updatedMs > lastUpdatedMs) {
          lastUpdatedMs = updatedMs;
          lastUpdatedAt = project.updated;
        }
        if (nowMs !== undefined) {
          if (updatedMs >= cutoffMs) {
            activeCount += 1;
          } else {
            inactiveCount += 1;
          }
        }
      }

      typeCounts[project.project_type] = (typeCounts[project.project_type] ?? 0) + 1;
    }

    const topProjects: TopProjectShare[] =
      totalDownloads > 0
        ? [...projects]
            .sort((a, b) => b.downloads - a.downloads)
            .slice(0, 5)
            .map((project) => ({
              id: project.id,
              title: project.title,
              downloads: project.downloads,
              sharePercent: (project.downloads / totalDownloads) * 100,
            }))
        : [];
    const topSharePercent =
      topProjects.length > 0 ? topProjects.reduce((sum, item) => sum + item.sharePercent, 0) : null;

    let topLicense: string | null = null;
    let topLicenseCount = 0;
    for (const [licenseId, count] of licenseCounts.entries()) {
      if (count > topLicenseCount) {
        topLicense = licenseId;
        topLicenseCount = count;
      }
    }

    return {
      totalProjects,
      totalDownloads,
      totalVersions,
      avgDownloads: totalProjects > 0 ? Math.round(totalDownloads / totalProjects) : 0,
      topProjects,
      topSharePercent,
      activeCount,
      inactiveCount,
      archivedCount,
      activePercent: totalProjects > 0 && nowMs !== undefined ? (activeCount / totalProjects) * 100 : null,
      openSourceCount,
      openSourcePercent: totalProjects > 0 ? (openSourceCount / totalProjects) * 100 : null,
      topLicense,
      lastUpdatedAt,
      typeCounts,
    };
  }, [projectsQuery.data, nowMs]);

  return {
    user: userQuery.data,
    projects: projectsQuery.data ?? [],
    stats,
    isUserLoading: userQuery.isLoading,
    isProjectsLoading: projectsQuery.isLoading,
    error: userQuery.error ?? projectsQuery.error ?? null,
  };
}
