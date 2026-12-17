import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { CACHE_TTL, retryUnlessNotFound, useModrinthQuery } from '@/hooks/modrinth/client';
import { computeUserPortfolioStats } from '@/lib/user-portfolio';
import type { Project, User } from '@/types/modrinth';
import type { UserPortfolioStats } from '@/types/types';

import { modrinthKeys } from './query-keys';
import { useModrinthLoaderTags } from './useProjectCounts';

/**
 * Query a Modrinth user by ID or username.
 *
 * @param idOrUsername - User ID or username.
 */
export function useModrinthUser(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useModrinthQuery<User>(modrinthKeys.user(trimmed), `/v2/user/${encodeURIComponent(trimmed)}`, {
    staleTime: undefined,
    enabled: trimmed.length > 0,
    retry: retryUnlessNotFound,
  });
}

/**
 * Query all projects owned by a Modrinth user.
 *
 * @param idOrUsername - User ID or username.
 */
export function useModrinthUserProjects(idOrUsername: string) {
  const trimmed = idOrUsername.trim();
  return useModrinthQuery<Project[]>(
    modrinthKeys.userProjects(trimmed),
    `/v2/user/${encodeURIComponent(trimmed)}/projects`,
    {
      staleTime: undefined,
      enabled: trimmed.length > 0,
      retry: retryUnlessNotFound,
    }
  );
}

/**
 * Load a user's profile, projects, and computed portfolio statistics.
 *
 * @param idOrUsername - User ID or username.
 */
export function useModrinthUserPortfolio(idOrUsername: string) {
  const userQuery = useModrinthUser(idOrUsername);
  const projectsQuery = useModrinthUserProjects(idOrUsername);
  const loaderTags = useModrinthLoaderTags();
  const { data: nowMs } = useQuery({
    queryKey: modrinthKeys.clientNowHourly(),
    queryFn: () => Math.floor(Date.now() / CACHE_TTL.ONE_HOUR) * CACHE_TTL.ONE_HOUR,
    staleTime: CACHE_TTL.ONE_HOUR,
  });

  const stats = useMemo<UserPortfolioStats>(
    () => computeUserPortfolioStats(projectsQuery.data ?? [], nowMs, loaderTags.data ?? undefined),
    [projectsQuery.data, nowMs, loaderTags.data]
  );

  return {
    user: userQuery.data,
    projects: projectsQuery.data ?? [],
    stats,
    isUserLoading: userQuery.isLoading,
    isProjectsLoading: projectsQuery.isLoading,
    error: userQuery.error ?? projectsQuery.error ?? null,
  };
}
