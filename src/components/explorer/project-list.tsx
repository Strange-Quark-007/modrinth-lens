'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { ProjectRow } from '@/components/project/project-row';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthEarliestVersions, useModrinthProjects, useModrinthSearch } from '@/hooks/modrinth/useProjects';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import type { ExplorerFiltersState } from './search-filters';

interface ProjectListProps {
  filters: ExplorerFiltersState;
  page: number;
  onPageChange: (nextPage: number) => void;
}

export function ProjectList({ filters, page, onPageChange }: ProjectListProps) {
  const { t } = useT();
  const offset = (page - 1) * filters.limit;

  const { data: nowMs } = useQuery({
    queryKey: ['client-now'],
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });

  const searchQuery = useModrinthSearch({
    ...filters,
    offset,
  });

  const hits = useMemo(() => searchQuery.data?.hits ?? [], [searchQuery.data]);
  const totalHits = searchQuery.data?.total_hits ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalHits / filters.limit));

  const projectIds = useMemo(() => hits.map((h) => h.project_id), [hits]);
  const batchQuery = useModrinthProjects(projectIds);
  const batchProjects = useMemo(() => batchQuery.data ?? [], [batchQuery.data]);
  const earliestVersionsQuery = useModrinthEarliestVersions(batchProjects);

  const projectsById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of batchProjects) {
      map.set(project.id, project);
    }
    return map;
  }, [batchProjects]);

  if (searchQuery.error) {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4">
        <Text variant="small" className="text-destructive">
          {t('explorer.error', { message: searchQuery.error.message })}
        </Text>
      </div>
    );
  }

  function handlePageAction(nextPage: number, scrollTop = false) {
    onPageChange(nextPage);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderPaginationBar(scrollTop = false) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-xs">
        <Text variant="small" muted className="font-mono text-xs tabular-nums">
          {searchQuery.isLoading
            ? t('explorer.loading')
            : t('explorer.results.count', { count: totalHits.toLocaleString('en-US') })}
        </Text>

        <div className="flex items-center gap-2">
          <Text variant="small" muted className="font-mono text-xs tabular-nums">
            {t('explorer.results.page', { page, totalPages })}
          </Text>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={page <= 1 || searchQuery.isLoading}
            onClick={() => handlePageAction(page - 1, scrollTop)}
          >
            <Text as="span" variant="inherit">
              {t('explorer.results.prev')}
            </Text>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={page >= totalPages || searchQuery.isLoading}
            onClick={() => handlePageAction(page + 1, scrollTop)}
          >
            <Text as="span" variant="inherit">
              {t('explorer.results.next')}
            </Text>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {renderPaginationBar(false)}

      <div className="space-y-2.5">
        {searchQuery.isLoading ? (
          Array.from({ length: Math.min(filters.limit, 8) }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton className="size-16 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-72" />
                </div>
              </div>
              <Skeleton className="h-4 w-40" />
            </div>
          ))
        ) : hits.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <Text variant="small" muted>
              {t('explorer.empty')}
            </Text>
          </div>
        ) : (
          hits.map((hit) => (
            <ProjectRow
              key={hit.project_id}
              hit={hit}
              project={projectsById.get(hit.project_id)}
              earliestVersion={earliestVersionsQuery.earliestByProjectId.get(hit.project_id)}
              isBatchLoading={batchQuery.isLoading}
              isEarliestVersionLoading={earliestVersionsQuery.isLoading}
              dateDisplay={filters.index === 'newest' ? 'published' : 'updated'}
              nowMs={nowMs}
            />
          ))
        )}
      </div>

      {!searchQuery.isLoading && hits.length > 0 && renderPaginationBar(true)}
    </div>
  );
}
