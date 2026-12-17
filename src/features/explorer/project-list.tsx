'use client';

import { useMemo, useState } from 'react';

import { ProjectCard, ProjectCardSkeleton } from '@/components/project/card/project-card';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { useModrinthEarliestVersions, useModrinthProjects, useModrinthSearch } from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { LatestReleaseInfo } from '@/lib/version-support';
import type { Project } from '@/types/modrinth';

import {
  type ContextualDownloadTier,
  getContextualDownloadTiers,
  getContextualUpdatedOptions,
  getUpdatedWithinFacet,
} from './contextual-filters';
import {
  getNumericFilterFacets,
  type NumericFilter,
  numericFiltersEqual,
  rangeToNumericFilter,
} from './custom-filters';
import { getDiscoveryPresetFacets } from './discovery-presets';
import { getDiscoveryPresetConfig } from './discovery-presets.config';
import type { ExplorerFiltersState } from './explorer-filters';
import { ProjectPagination } from './project-pagination';

interface ProjectListProps {
  filters: ExplorerFiltersState;
  page: number;
  onPageChange: (nextPage: number) => void;
  onFiltersChange: (next: ExplorerFiltersState) => void;
  latestRelease: LatestReleaseInfo | null;
  isVersionTagsLoading: boolean;
  versionTagsError: Error | null;
}

const CONTEXTUAL_FILTER_HIT_THRESHOLD = 1_500;

function downloadTierToNumericFilter(tier: ContextualDownloadTier): NumericFilter {
  return {
    min: String(tier.min),
    max: tier.max !== null ? String(tier.max) : '',
  };
}

/**
 * Explorer results list with contextual sub-filters and pagination.
 *
 * @param props - Active filters, pagination state, and version-tag status.
 */
export function ProjectList({
  filters,
  page,
  onPageChange,
  onFiltersChange,
  latestRelease,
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
      }),
    [filters.preset, filters.omittedFacets, nowMs, latestRelease]
  );
  const requiresLatestRelease = activePreset?.versionRule === 'latest-series';
  const needsVersionTags = requiresLatestRelease;
  const waitingForVersionTags = needsVersionTags && isVersionTagsLoading;
  const canQuery = !requiresLatestRelease || Boolean(latestRelease);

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
  const presetDownloads = rangeToNumericFilter(presetDownloadRange);
  const downloadTiers = getContextualDownloadTiers(presetDownloadRange);
  const updatedDayOptions = filters.index === 'updated' ? [] : getContextualUpdatedOptions(activePreset?.id);
  const visibleUpdatedDays =
    filters.updatedWithinDays !== null && !updatedDayOptions.includes(filters.updatedWithinDays)
      ? [...updatedDayOptions, filters.updatedWithinDays].sort((a, b) => a - b)
      : updatedDayOptions;
  const hasCustomDownloads = !numericFiltersEqual(filters.downloads, presetDownloads);
  // A single option is not a refinement: it either duplicates the preset range
  // or is already selected. Keep it only when it is the active custom value.
  const showDownloadTiers = downloadTiers.length > 1 || hasCustomDownloads;
  const showUpdatedDays = visibleUpdatedDays.length > 1 || filters.updatedWithinDays !== null;
  const showContextualFilters =
    Boolean(activePreset) &&
    ((showDownloadTiers && hasCustomDownloads) ||
      (showUpdatedDays && filters.updatedWithinDays !== null) ||
      (!isLoading && totalHits > CONTEXTUAL_FILTER_HIT_THRESHOLD && (showDownloadTiers || showUpdatedDays)));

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

  return (
    <div className="space-y-3">
      {showContextualFilters && (
        <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
            <span className="text-xs font-medium text-muted-foreground">{t('explorer.subFilters.heading')}</span>

            {showDownloadTiers && (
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

            {showUpdatedDays && (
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

      <ProjectPagination
        activePage={activePage}
        totalPages={totalPages}
        totalHits={totalHits}
        isLoading={isLoading}
        onPageAction={handlePageAction}
      />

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

      {!isLoading && hits.length > 0 && (
        <ProjectPagination
          activePage={activePage}
          totalPages={totalPages}
          totalHits={totalHits}
          isLoading={isLoading}
          scrollTop
          onPageAction={handlePageAction}
        />
      )}
    </div>
  );
}
