import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { ApiError } from '@/lib/api-client';
import type { Project, SearchResults, Statistics, TeamMember, Version } from '@/types/modrinth';
import type { ModrinthOrganization, ModrinthSearchParams } from '@/types/types';

import { buildModrinthSearchUrl, CACHE_TTL, modrinthFetcher, useModrinthQuery } from './client';
import { modrinthKeys } from './query-keys';

export function useModrinthSearch(params: ModrinthSearchParams, options?: { enabled?: boolean }) {
  const endpoint = buildModrinthSearchUrl(params);
  return useModrinthQuery<SearchResults>(modrinthKeys.search(params), endpoint, {
    staleTime: undefined,
    placeholderData: (prev) => prev,
    enabled: options?.enabled,
  });
}

export function useModrinthProjects(projectIds: string[]) {
  const sortedIds = [...projectIds].sort();
  const params = new URLSearchParams({
    ids: JSON.stringify(sortedIds),
  });

  return useModrinthQuery<Project[]>(modrinthKeys.projects(sortedIds), `/v2/projects?${params.toString()}`, {
    staleTime: undefined,
    enabled: sortedIds.length > 0,
  });
}

export function useModrinthStatistics() {
  return useModrinthQuery<Statistics>(modrinthKeys.statistics(), '/v2/statistics', {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });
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
    queryKey: modrinthKeys.earliestVersions(versionIds),
    enabled: versionIds.length > 0,
    staleTime: CACHE_TTL.FOREVER,
    queryFn: async () => {
      const chunkSize = 50;
      const chunks: string[][] = [];
      for (let i = 0; i < versionIds.length; i += chunkSize) {
        chunks.push(versionIds.slice(i, i + chunkSize));
      }
      const results = await Promise.all(
        chunks.map((chunk) =>
          modrinthFetcher<Version[]>(`/v2/versions?ids=${encodeURIComponent(JSON.stringify(chunk))}`)
        )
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

export function useModrinthProject(idOrSlug: string) {
  const trimmed = idOrSlug.trim();
  return useModrinthQuery<Project>(modrinthKeys.project(trimmed), `/v2/project/${encodeURIComponent(trimmed)}`, {
    staleTime: CACHE_TTL.TEN_MINUTES,
    enabled: trimmed.length > 0,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) {
        return false;
      }
      return failureCount < 3;
    },
  });
}

export function useModrinthOrganization(idOrSlug: string, enabled = true) {
  const trimmed = idOrSlug.trim();
  return useModrinthQuery<ModrinthOrganization>(
    modrinthKeys.organization(trimmed),
    `/v3/organization/${encodeURIComponent(trimmed)}`,
    {
      staleTime: CACHE_TTL.ONE_HOUR,
      enabled: enabled && trimmed.length > 0,
    }
  );
}

export function useModrinthProjectMembers(idOrSlug: string, enabled = true) {
  const trimmed = idOrSlug.trim();
  return useModrinthQuery<TeamMember[]>(
    modrinthKeys.projectMembers(trimmed),
    `/v2/project/${encodeURIComponent(trimmed)}/members`,
    {
      staleTime: CACHE_TTL.ONE_HOUR,
      enabled: enabled && trimmed.length > 0,
    }
  );
}

export function useModrinthProjectVersions(idOrSlug: string, enabled = true) {
  const trimmed = idOrSlug.trim();
  return useModrinthQuery<Version[]>(
    modrinthKeys.projectVersions(trimmed),
    `/v2/project/${encodeURIComponent(trimmed)}/version`,
    {
      enabled: enabled && trimmed.length > 0,
      staleTime: CACHE_TTL.TEN_MINUTES,
    }
  );
}
