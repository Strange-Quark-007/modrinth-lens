'use client';

import { useMemo, useState } from 'react';

import { ProjectCard, ProjectCardSkeleton } from '@/components/project/card/project-card';
import { Text } from '@/components/typography/text';
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useModrinthEarliestVersions, useModrinthProjects, useModrinthSearch } from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import { getNumericFilterFacets } from './custom-filters';
import { getDiscoveryPresetFacets } from './discovery-presets';
import type { ExplorerFiltersState } from './search-filters';

interface ProjectListProps {
  filters: ExplorerFiltersState;
  page: number;
  onPageChange: (nextPage: number) => void;
}

type PageItem = number | 'ellipsis';

function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const leftSibling = Math.max(current - 1, 1);
  const rightSibling = Math.min(current + 1, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  if (!showLeftEllipsis) {
    return [1, 2, 3, 4, 5, 'ellipsis', total];
  }

  if (!showRightEllipsis) {
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, 'ellipsis', leftSibling, current, rightSibling, 'ellipsis', total];
}

export function ProjectList({ filters, page, onPageChange }: ProjectListProps) {
  const { t } = useT();
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [prevPage, setPrevPage] = useState(page);

  if (page !== prevPage) {
    setPrevPage(page);
    setPendingPage(null);
  }

  const activePage = pendingPage ?? page;
  const offset = (activePage - 1) * filters.limit;

  const nowMs = useNowMs();

  const presetFacets = useMemo(
    () =>
      getDiscoveryPresetFacets(filters.preset, {
        nowMs,
      }),
    [filters.preset, nowMs]
  );

  const customFacets = useMemo(
    () => [
      ...getNumericFilterFacets('downloads', filters.downloads),
      ...getNumericFilterFacets('follows', filters.follows),
    ],
    [filters.downloads, filters.follows]
  );

  const facets = useMemo(() => [...presetFacets, ...customFacets], [presetFacets, customFacets]);

  const countQuery = useModrinthSearch(
    { ...filters, offset: 0, limit: 0, facets },
    { enabled: filters.order === 'asc' }
  );
  const ascTotalHits = countQuery.data?.total_hits ?? 0;
  const ascPageLimit = Math.max(0, Math.min(filters.limit, ascTotalHits - (activePage - 1) * filters.limit));
  const ascOffset = Math.max(0, ascTotalHits - activePage * filters.limit);

  const searchQuery = useModrinthSearch(
    {
      ...filters,
      offset: filters.order === 'asc' ? ascOffset : offset,
      limit: filters.order === 'asc' ? ascPageLimit : filters.limit,
      facets,
    },
    { enabled: filters.order === 'desc' || (countQuery.isSuccess && !countQuery.isPlaceholderData && ascPageLimit > 0) }
  );

  const rawHits = useMemo(() => searchQuery.data?.hits ?? [], [searchQuery.data]);
  const hits = useMemo(() => (filters.order === 'asc' ? [...rawHits].reverse() : rawHits), [rawHits, filters.order]);
  const totalHits = filters.order === 'asc' ? ascTotalHits : (searchQuery.data?.total_hits ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalHits / filters.limit));
  const isLoading =
    searchQuery.isLoading ||
    searchQuery.isPlaceholderData ||
    (filters.order === 'asc' && (countQuery.isLoading || countQuery.isPlaceholderData));
  const error = searchQuery.error ?? countQuery.error;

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

  if (error) {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4">
        <Text variant="small" className="text-destructive">
          {t('explorer.error', { message: error.message })}
        </Text>
      </div>
    );
  }

  function handlePageAction(nextPage: number, scrollTop = false) {
    setPendingPage(nextPage);
    onPageChange(nextPage);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderPaginationBar(scrollTop = false) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-xs">
        <Text variant="small" muted className="font-mono text-xs tabular-nums">
          {isLoading ? t('explorer.loading') : t('label.projectCount', { count: totalHits.toLocaleString('en-US') })}
        </Text>

        <Pagination className="w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={activePage <= 1 || isLoading}
                onClick={() => handlePageAction(activePage - 1, scrollTop)}
              >
                {t('label.previous')}
              </PaginationPrevious>
            </PaginationItem>

            {getPageItems(activePage, totalPages).map((item, index) =>
              item === 'ellipsis' ? (
                <PaginationItem key={`ellipsis-${index}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationButton
                    isActive={item === activePage}
                    disabled={isLoading}
                    onClick={() => handlePageAction(item, scrollTop)}
                    className="size-8 px-0"
                  >
                    {item}
                  </PaginationButton>
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                disabled={activePage >= totalPages || isLoading}
                onClick={() => handlePageAction(activePage + 1, scrollTop)}
              >
                {t('label.next')}
              </PaginationNext>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {renderPaginationBar(false)}

      <div className="space-y-2.5">
        {isLoading ? (
          Array.from({ length: Math.min(filters.limit, 8) }).map((_, idx) => <ProjectCardSkeleton key={idx} />)
        ) : hits.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <Text variant="small" muted>
              {t('explorer.empty')}
            </Text>
          </div>
        ) : (
          hits.map((hit) => (
            <ProjectCard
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

      {!isLoading && hits.length > 0 && renderPaginationBar(true)}
    </div>
  );
}
