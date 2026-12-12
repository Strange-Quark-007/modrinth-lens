import { useApiQuery } from '@/hooks/useApi';
import type { Project, SearchProjectsData, SearchResults } from '@/types/modrinth';

export type ProjectTypeFilter = 'all' | 'mod' | 'modpack' | 'resourcepack' | 'shader';
export type SearchSortIndex = NonNullable<NonNullable<SearchProjectsData['query']>['index']>;

export interface ModrinthSearchParams {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  offset: number;
  limit: number;
}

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

  if (projectType !== 'all') {
    params.set('facets', JSON.stringify([[`project_type:${projectType}`]]));
  }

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
