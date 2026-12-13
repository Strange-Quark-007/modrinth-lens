'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ProjectRow } from '@/components/project/project-row';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthEarliestVersions } from '@/hooks/modrinth/useProjects';
import { isProjectInactive, useModrinthUserPortfolio } from '@/hooks/modrinth/useUserPortfolio';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import { UserHeader } from './user-header';
import { type LifecycleFilter, UserProjectFilters, type UserProjectSort } from './user-project-filters';
import { UserStats } from './user-stats';

function getPubDelayMs(project: Project): number {
  if (!project.published || !project.approved) {
    return -1;
  }
  const diff = new Date(project.approved).getTime() - new Date(project.published).getTime();
  return !Number.isNaN(diff) && diff > 0 ? diff : -1;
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
  const params = useParams<{ username?: string }>();
  const username = params.username ? decodeURIComponent(params.username) : '';
  const { t } = useT();
  const { user, projects, stats, isUserLoading, isProjectsLoading, error } = useModrinthUserPortfolio(username);
  const earliestVersionsQuery = useModrinthEarliestVersions(projects);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [lifecycleFilter, setLifecycleFilter] = useState<LifecycleFilter>('all');
  const [sortBy, setSortBy] = useState<UserProjectSort>('downloads');

  const { data: nowMs } = useQuery({
    queryKey: ['client-now'],
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });

  const activeType = selectedType === 'all' || stats.typeCounts[selectedType] ? selectedType : 'all';

  const visibleProjects = useMemo(() => {
    const byType = activeType === 'all' ? projects : projects.filter((p) => p.project_type === activeType);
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
  }, [projects, activeType, lifecycleFilter, nowMs, sortBy]);

  const isLoading = isUserLoading || isProjectsLoading;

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
            <Skeleton key={idx} className="h-28 w-full rounded-lg" />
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
            <ProjectRow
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
