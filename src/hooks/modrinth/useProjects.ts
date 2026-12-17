import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { Project, SearchResults, Statistics, TeamMember, Version } from '@/types/modrinth';
import type { ModrinthOrganization, ModrinthSearchParams } from '@/types/types';

import { buildModrinthSearchUrl, CACHE_TTL, modrinthFetcher, retryUnlessNotFound, useModrinthQuery } from './client';
import { modrinthKeys } from './query-keys';

const VERSION_BATCH_SIZE = 50;

function fetchVersionBatches(versionIds: string[]): Promise<Version[]> {
  const chunks: string[][] = [];
  for (let i = 0; i < versionIds.length; i += VERSION_BATCH_SIZE) {
    chunks.push(versionIds.slice(i, i + VERSION_BATCH_SIZE));
  }
  return Promise.all(
    chunks.map((chunk) => modrinthFetcher<Version[]>(`/v2/versions?ids=${encodeURIComponent(JSON.stringify(chunk))}`))
  ).then((results) => results.flatMap((batch) => batch ?? []));
}

/**
 * Search Modrinth projects with explorer filters and facets.
 *
 * @param params - Search query, filters, sort, and pagination.
 * @param options - Optional `enabled` toggle.
 */
export function useModrinthSearch(params: ModrinthSearchParams, options?: { enabled?: boolean }) {
  const endpoint = buildModrinthSearchUrl(params);
  return useModrinthQuery<SearchResults>(modrinthKeys.search(params), endpoint, {
    staleTime: undefined,
    placeholderData: (prev) => prev,
    enabled: options?.enabled,
  });
}

/**
 * Batch-load full project records for a list of project IDs.
 *
 * @param projectIds - Project IDs to fetch.
 */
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

/** Query global Modrinth project and version statistics. */
export function useModrinthStatistics() {
  return useModrinthQuery<Statistics>(modrinthKeys.statistics(), '/v2/statistics', {
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
  });
}

/**
 * Load the first version ID of each project in chunked batches.
 *
 * @param projects - Projects whose first listed version should be fetched.
 */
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
    queryFn: () => fetchVersionBatches(versionIds),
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

/**
 * Query one Modrinth project by ID or slug.
 *
 * @param idOrSlug - Project ID or slug.
 */
export function useModrinthProject(idOrSlug: string) {
  const trimmed = idOrSlug.trim();
  return useModrinthQuery<Project>(modrinthKeys.project(trimmed), `/v2/project/${encodeURIComponent(trimmed)}`, {
    staleTime: CACHE_TTL.TEN_MINUTES,
    enabled: trimmed.length > 0,
    retry: retryUnlessNotFound,
  });
}

/**
 * Query the organization that owns a project.
 *
 * @param idOrSlug - Organization ID or slug.
 * @param enabled - Whether the query may run.
 */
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

/**
 * Query team members for a project.
 *
 * @param idOrSlug - Project ID or slug.
 * @param enabled - Whether the query may run.
 */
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

/**
 * Query every published version of a project.
 *
 * @param idOrSlug - Project ID or slug.
 * @param enabled - Whether the query may run.
 */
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
