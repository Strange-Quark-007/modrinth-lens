import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getProjectTypeTags } from '@/lib/project-types';
import type { Project, User } from '@/types/modrinth';
import type { TopProjectShare, UserPortfolioStats } from '@/types/types';

import { CACHE_TTL, ONE_YEAR_MS, useModrinthQuery } from './client';
import { modrinthKeys } from './query-keys';
import { useModrinthLoaderTags } from './useProjectCounts';

export function isProjectInactive(project: Project, nowMs?: number): boolean {
  if (nowMs === undefined) {
    return false;
  }
  const updatedMs = new Date(project.updated).getTime();
  return !Number.isNaN(updatedMs) && updatedMs < nowMs - ONE_YEAR_MS;
}

export function useModrinthUser(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useModrinthQuery<User>(modrinthKeys.user(trimmed), `/v2/user/${encodeURIComponent(trimmed)}`, {
    staleTime: undefined,
    enabled: trimmed.length > 0,
  });
}

export function useModrinthUserProjects(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useModrinthQuery<Project[]>(
    modrinthKeys.userProjects(trimmed),
    `/v2/user/${encodeURIComponent(trimmed)}/projects`,
    {
      staleTime: undefined,
      enabled: trimmed.length > 0,
    }
  );
}

export function useModrinthUserPortfolio(idOrUsername: string) {
  const userQuery = useModrinthUser(idOrUsername);
  const projectsQuery = useModrinthUserProjects(idOrUsername);
  const loaderTags = useModrinthLoaderTags();
  const { data: nowMs } = useQuery({
    queryKey: ['client-now-hourly'],
    queryFn: () => Math.floor(Date.now() / CACHE_TTL.ONE_HOUR) * CACHE_TTL.ONE_HOUR,
    staleTime: CACHE_TTL.ONE_HOUR,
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

      for (const type of getProjectTypeTags(project, loaderTags.data ?? undefined)) {
        typeCounts[type] = (typeCounts[type] ?? 0) + 1;
      }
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
  }, [projectsQuery.data, nowMs, loaderTags.data]);

  return {
    user: userQuery.data,
    projects: projectsQuery.data ?? [],
    stats,
    isUserLoading: userQuery.isLoading,
    isProjectsLoading: projectsQuery.isLoading,
    error: userQuery.error ?? projectsQuery.error ?? null,
  };
}
