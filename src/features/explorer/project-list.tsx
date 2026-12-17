'use client';

import { ShuffleIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ProjectCard, ProjectCardSkeleton } from '@/components/project/card/project-card';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useModrinthEarliestVersions, useModrinthProjects, useModrinthSearch } from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { LatestReleaseInfo, MinecraftRelease } from '@/lib/version-support';
import type { Project } from '@/types/modrinth';

import {
  type ContextualDownloadTier,
  getContextualDownloadTiers,
  getContextualUpdatedOptions,
  getUpdatedWithinFacet,
} from './contextual-filters';
import { getNumericFilterFacets, type NumericFilter } from './custom-filters';
import { getDiscoveryPresetFacets } from './discovery-presets';
import { getDiscoveryPresetConfig, type PresetNumericRange } from './discovery-presets.config';
import type { ExplorerFiltersState } from './search-filters';

interface ProjectListProps {
  filters: ExplorerFiltersState;
  page: number;
  onPageChange: (nextPage: number) => void;
  onFiltersChange: (next: ExplorerFiltersState) => void;
  latestRelease: LatestReleaseInfo | null;
  recentReleases: readonly MinecraftRelease[];
  isVersionTagsLoading: boolean;
  versionTagsError: Error | null;
}

const CONTEXTUAL_FILTER_HIT_THRESHOLD = 1_500;

function presetRangeToNumericFilter(range?: PresetNumericRange): NumericFilter | null {
  if (!range || (range.min === undefined && range.max === undefined)) {
    return null;
  }
  return {
    min: range.min !== undefined ? String(range.min) : '',
    max: range.max !== undefined ? String(range.max) : '',
  };
}

function downloadTierToNumericFilter(tier: ContextualDownloadTier): NumericFilter {
  return {
    min: String(tier.min),
    max: tier.max !== null ? String(tier.max) : '',
  };
}

function numericFiltersEqual(a: NumericFilter | null, b: NumericFilter | null): boolean {
  return (a?.min ?? '') === (b?.min ?? '') && (a?.max ?? '') === (b?.max ?? '');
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

export function ProjectList({
  filters,
  page,
  onPageChange,
  onFiltersChange,
  latestRelease,
  recentReleases,
  isVersionTagsLoading,
  versionTagsError,
}: ProjectListProps) {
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
  const activePreset = getDiscoveryPresetConfig(filters.preset);

  const presetFacets = useMemo(
    () =>
      getDiscoveryPresetFacets(filters.preset, {
        nowMs,
        omittedFacets: filters.omittedFacets,
        latestRelease,
        recentReleases,
      }),
    [filters.preset, filters.omittedFacets, nowMs, latestRelease, recentReleases]
  );
  const requiresLatestRelease = activePreset?.versionRule === 'latest-series';
  const requiresRecentVersions = activePreset?.versionRule === 'recent-releases';
  const needsVersionTags = requiresLatestRelease || requiresRecentVersions;
  const waitingForVersionTags = needsVersionTags && isVersionTagsLoading;
  const canQuery =
    (!requiresLatestRelease || Boolean(latestRelease)) && (!requiresRecentVersions || recentReleases.length > 0);

  const customFacets = useMemo(
    () => [
      ...(filters.updatedWithinDays !== null && nowMs !== undefined
        ? [[getUpdatedWithinFacet(nowMs, filters.updatedWithinDays)]]
        : []),
      ...getNumericFilterFacets('downloads', filters.downloads),
      ...getNumericFilterFacets('follows', filters.follows),
    ],
    [filters.updatedWithinDays, filters.downloads, filters.follows, nowMs]
  );

  const facets = useMemo(() => [...presetFacets, ...customFacets], [presetFacets, customFacets]);

  const countQuery = useModrinthSearch(
    { ...filters, offset: 0, limit: 0, facets },
    { enabled: canQuery && filters.order === 'asc' }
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
    {
      enabled:
        canQuery &&
        (filters.order === 'desc' || (countQuery.isSuccess && !countQuery.isPlaceholderData && ascPageLimit > 0)),
    }
  );

  const rawHits = useMemo(() => searchQuery.data?.hits ?? [], [searchQuery.data]);
  const hits = useMemo(() => (filters.order === 'asc' ? [...rawHits].reverse() : rawHits), [rawHits, filters.order]);
  const totalHits = filters.order === 'asc' ? ascTotalHits : (searchQuery.data?.total_hits ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalHits / filters.limit));
  const isLoading =
    waitingForVersionTags ||
    searchQuery.isLoading ||
    searchQuery.isPlaceholderData ||
    (filters.order === 'asc' && (countQuery.isLoading || countQuery.isPlaceholderData));
  const error = (needsVersionTags ? versionTagsError : null) ?? searchQuery.error ?? countQuery.error;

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

  const presetDownloadRange = activePreset?.downloads;
  const presetDownloads = presetRangeToNumericFilter(presetDownloadRange);
  const downloadTiers = getContextualDownloadTiers(presetDownloadRange);
  const updatedDayOptions = filters.index === 'updated' ? [] : getContextualUpdatedOptions(activePreset?.id);
  const visibleUpdatedDays =
    filters.updatedWithinDays !== null && !updatedDayOptions.includes(filters.updatedWithinDays)
      ? [...updatedDayOptions, filters.updatedWithinDays].sort((a, b) => a - b)
      : updatedDayOptions;
  const hasCustomDownloads = !numericFiltersEqual(filters.downloads, presetDownloads);
  const showContextualFilters =
    Boolean(activePreset) &&
    (hasCustomDownloads ||
      filters.updatedWithinDays !== null ||
      (!isLoading && totalHits > CONTEXTUAL_FILTER_HIT_THRESHOLD));

  function handleDownloadTierClick(tier: ContextualDownloadTier) {
    const tierFilter = downloadTierToNumericFilter(tier);
    const isActive = numericFiltersEqual(filters.downloads, tierFilter);
    onFiltersChange({
      ...filters,
      downloads: isActive ? presetDownloads : tierFilter,
    });
  }

  function handleUpdatedWithinClick(days: number) {
    onFiltersChange({
      ...filters,
      updatedWithinDays: filters.updatedWithinDays === days ? null : days,
    });
  }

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

  function handleRandomPage(scrollTop: boolean) {
    if (totalPages <= 1 || isLoading) {
      return;
    }
    let nextPage = Math.floor(Math.random() * (totalPages - 1)) + 1;
    if (nextPage >= activePage) {
      nextPage += 1;
    }
    handlePageAction(nextPage, scrollTop);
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

            <PaginationItem>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <PaginationButton
                      size="sm"
                      disabled={totalPages <= 1 || isLoading}
                      aria-label={t('explorer.pagination.shuffle')}
                      onClick={() => handleRandomPage(scrollTop)}
                      className="px-2.5"
                    >
                      <ShuffleIcon className="size-4" />
                    </PaginationButton>
                  }
                />
                <TooltipContent>{t('explorer.pagination.shuffle')}</TooltipContent>
              </Tooltip>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {showContextualFilters && (
        <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
            <span className="text-xs font-medium text-muted-foreground">{t('explorer.subFilters.heading')}</span>

            {downloadTiers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-muted-foreground">
                  {t('explorer.subFilters.downloads')}
                </span>
                {downloadTiers.map((tier) => {
                  const isActive = numericFiltersEqual(filters.downloads, downloadTierToNumericFilter(tier));
                  const label =
                    tier.labelMax !== null
                      ? t('explorer.subFilters.downloadRange', {
                          min: formatCompactNumber(tier.labelMin),
                          max: formatCompactNumber(tier.labelMax),
                        })
                      : t('explorer.subFilters.downloadRangeOpen', {
                          min: formatCompactNumber(tier.labelMin),
                        });
                  return (
                    <Button
                      key={tier.id}
                      type="button"
                      size="xs"
                      variant={isActive ? 'default' : 'outline'}
                      aria-pressed={isActive}
                      onClick={() => handleDownloadTierClick(tier)}
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            )}

            {visibleUpdatedDays.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-muted-foreground">
                  {t('explorer.subFilters.updated')}
                </span>
                {visibleUpdatedDays.map((days) => {
                  const isActive = filters.updatedWithinDays === days;
                  return (
                    <Button
                      key={days}
                      type="button"
                      size="xs"
                      variant={isActive ? 'default' : 'outline'}
                      aria-pressed={isActive}
                      onClick={() => handleUpdatedWithinClick(days)}
                    >
                      {t('explorer.subFilters.updatedDays', { days })}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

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
