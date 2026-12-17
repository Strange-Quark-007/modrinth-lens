'use client';

import { notFound, useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ProjectCard, ProjectCardSkeleton } from '@/components/project/card/project-card';
import { Text } from '@/components/typography/text';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthEarliestVersions } from '@/hooks/modrinth/useProjects';
import { useModrinthUserPortfolio } from '@/hooks/modrinth/useUserPortfolio';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { ApiError } from '@/lib/api-client';
import { getProjectTypeTags } from '@/lib/project-types';
import { isProjectInactive } from '@/lib/user-portfolio';
import { getPositiveDiffMs } from '@/lib/utils';
import type { Project } from '@/types/modrinth';

import { UserHeader } from './user-header';
import { type LifecycleFilter, UserProjectFilters, type UserProjectSort } from './user-project-filters';
import { UserStats } from './user-stats';

interface UserRouteParams extends Record<string, string | string[]> {
  username: string;
}

function getPubDelayMs(project: Project): number {
  return getPositiveDiffMs(project.published, project.approved) ?? -1;
}

function sortProjects(projects: Project[], sortBy: UserProjectSort): Project[] {
  return [...projects].sort((a, b) => {
    switch (sortBy) {
      case 'downloads':
        return b.downloads - a.downloads;
      case 'followers':
        return b.followers - a.followers;
      case 'newest':
        return new Date(b.published).getTime() - new Date(a.published).getTime();
      case 'updated':
        return new Date(b.updated).getTime() - new Date(a.updated).getTime();
      case 'pubDelayDesc': {
        const diff = getPubDelayMs(b) - getPubDelayMs(a);
        return diff !== 0 ? diff : b.downloads - a.downloads;
      }
      case 'pubDelayAsc': {
        const aDelay = getPubDelayMs(a);
        const bDelay = getPubDelayMs(b);
        if (aDelay === -1 && bDelay === -1) {
          return b.downloads - a.downloads;
        }
        if (aDelay === -1) {
          return 1;
        }
        if (bDelay === -1) {
          return -1;
        }
        const diff = aDelay - bDelay;
        return diff !== 0 ? diff : b.downloads - a.downloads;
      }
    }
  });
}

export function UserPage() {
  const params = useParams<UserRouteParams>();
  const username = params.username ? decodeURIComponent(params.username) : '';
  const { t } = useT();
  const { user, projects, stats, isUserLoading, isProjectsLoading, error } = useModrinthUserPortfolio(username);
  const earliestVersionsQuery = useModrinthEarliestVersions(projects);
  const loaderTags = useModrinthLoaderTags();
  const [selectedType, setSelectedType] = useState<string>('all');
  const [lifecycleFilter, setLifecycleFilter] = useState<LifecycleFilter>('all');
  const [sortBy, setSortBy] = useState<UserProjectSort>('downloads');

  const nowMs = useNowMs();

  const activeType = selectedType === 'all' || stats.typeCounts[selectedType] ? selectedType : 'all';

  const visibleProjects = useMemo(() => {
    const byType =
      activeType === 'all'
        ? projects
        : projects.filter((p) => getProjectTypeTags(p, loaderTags.data ?? undefined).includes(activeType));
    const byLifecycle = byType.filter((project) => {
      switch (lifecycleFilter) {
        case 'active':
          return !isProjectInactive(project, nowMs);
        case 'inactive':
          return isProjectInactive(project, nowMs);
        case 'archived':
          return project.status === 'archived';
        case 'all':
          return true;
      }
    });
    return sortProjects(byLifecycle, sortBy);
  }, [projects, activeType, lifecycleFilter, nowMs, sortBy, loaderTags.data]);

  const isLoading = isUserLoading || isProjectsLoading;

  if (error instanceof ApiError && error.status === 404) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {error && (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"
        >
          {t('user.error', { message: error.message })}
        </Text>
      )}
      <UserHeader username={username} user={user} stats={stats} isLoading={isUserLoading} nowMs={nowMs} />
      <UserStats projects={projects} stats={stats} isLoading={isLoading} />
      <UserProjectFilters
        stats={stats}
        activeType={activeType}
        onTypeChange={setSelectedType}
        lifecycleFilter={lifecycleFilter}
        onLifecycleChange={setLifecycleFilter}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />
      {isProjectsLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <ProjectCardSkeleton key={idx} />
          ))}
        </div>
      ) : visibleProjects.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Text variant="small" muted>
            {t('user.empty')}
          </Text>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              earliestVersion={earliestVersionsQuery.earliestByProjectId.get(project.id)}
              isEarliestVersionLoading={earliestVersionsQuery.isLoading}
              nowMs={nowMs}
              showAuthor={false}
              dateDisplay={sortBy === 'newest' ? 'published' : 'updated'}
            />
          ))}
        </div>
      )}
    </div>
  );
}
