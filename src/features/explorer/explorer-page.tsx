'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthGameVersionTags, useModrinthLatestGameVersion } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { getLoaderNamesForType } from '@/lib/loader-tags';
import { getRecentStableReleases } from '@/lib/version-support';
import type {
  LoaderProjectType,
  OpenSourceFilter,
  ProjectEnvironmentFilter,
  ProjectTypeFilter,
  SearchSortIndex,
} from '@/types/types';

import { parseUpdatedWithinDays } from './contextual-filters';
import { parseNumericFilter } from './custom-filters';
import { DISCOVERY_PRESET_IDS, PORT_CANDIDATE_RECENT_RELEASES } from './discovery-presets';
import type { DiscoveryPresetId } from './discovery-presets.config';
import { ProjectList } from './project-list';
import { DEFAULT_EXPLORER_FILTERS, type ExplorerFiltersState, SearchFilters } from './search-filters';

const VALID_TYPES = new Set<ProjectTypeFilter>([
  'all',
  'mod',
  'modpack',
  'resourcepack',
  'shader',
  'plugin',
  'datapack',
]);
const VALID_ENVIRONMENTS = new Set<ProjectEnvironmentFilter>(['all', 'client', 'server', 'client-only', 'server-only']);
const VALID_OPEN_SOURCE = new Set<OpenSourceFilter>(['all', 'open', 'closed']);
const VALID_SORTS = new Set<SearchSortIndex>(['downloads', 'follows', 'newest', 'updated', 'relevance']);
const VALID_LIMITS = new Set([10, 20, 50, 100]);

function buildExplorerUrl(filters: ExplorerFiltersState, page: number): string {
  const params = new URLSearchParams();
  if (filters.query) {
    params.set('query', filters.query);
  }
  if (filters.projectType !== DEFAULT_EXPLORER_FILTERS.projectType) {
    params.set('type', filters.projectType);
  }
  if (filters.environment !== DEFAULT_EXPLORER_FILTERS.environment) {
    params.set('env', filters.environment);
  }
  if (filters.openSource !== DEFAULT_EXPLORER_FILTERS.openSource) {
    params.set('oss', filters.openSource);
  }
  if (filters.loader) {
    params.set('loader', filters.loader);
  }
  if (filters.gameVersion) {
    params.set('version', filters.gameVersion);
  }
  if (filters.preset) {
    params.set('preset', filters.preset);
  }
  if (filters.omittedFacets.length > 0) {
    params.set('omit', filters.omittedFacets.join(','));
  }
  if (filters.downloads?.min.trim()) {
    params.set('dlMin', filters.downloads.min);
  }
  if (filters.downloads?.max.trim()) {
    params.set('dlMax', filters.downloads.max);
  }
  if (filters.follows?.min.trim()) {
    params.set('flMin', filters.follows.min);
  }
  if (filters.follows?.max.trim()) {
    params.set('flMax', filters.follows.max);
  }
  if (filters.updatedWithinDays !== null) {
    params.set('updated', String(filters.updatedWithinDays));
  }
  if (filters.index !== DEFAULT_EXPLORER_FILTERS.index) {
    params.set('sort', filters.index);
  }
  if (filters.order !== DEFAULT_EXPLORER_FILTERS.order) {
    params.set('order', filters.order);
  }
  if (filters.limit !== DEFAULT_EXPLORER_FILTERS.limit) {
    params.set('limit', String(filters.limit));
  }
  if (page > 1) {
    params.set('page', String(page));
  }

  const qs = params.toString();
  return qs ? `/explorer?${qs}` : '/explorer';
}

export function ExplorerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useT();

  const urlQuery = searchParams.get('query') ?? DEFAULT_EXPLORER_FILTERS.query;
  const rawType = searchParams.get('type') as ProjectTypeFilter | null;
  const rawEnvironment = searchParams.get('env') as ProjectEnvironmentFilter | null;
  const rawOpenSource = searchParams.get('oss') as OpenSourceFilter | null;
  const rawLoader = searchParams.get('loader');
  const rawVersion = searchParams.get('version');
  const rawPreset = searchParams.get('preset') as DiscoveryPresetId | null;
  const rawOmit = searchParams.get('omit');
  const rawDlMin = searchParams.get('dlMin');
  const rawDlMax = searchParams.get('dlMax');
  const rawFlMin = searchParams.get('flMin');
  const rawFlMax = searchParams.get('flMax');
  const rawUpdated = searchParams.get('updated');
  const rawSort = searchParams.get('sort') as SearchSortIndex | null;
  const rawOrder = searchParams.get('order');
  const rawLimit = Number(searchParams.get('limit'));
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const filters = useMemo<ExplorerFiltersState>(
    () => ({
      query: urlQuery,
      projectType: rawType && VALID_TYPES.has(rawType) ? rawType : DEFAULT_EXPLORER_FILTERS.projectType,
      environment:
        rawEnvironment && VALID_ENVIRONMENTS.has(rawEnvironment)
          ? rawEnvironment
          : DEFAULT_EXPLORER_FILTERS.environment,
      openSource:
        rawOpenSource && VALID_OPEN_SOURCE.has(rawOpenSource) ? rawOpenSource : DEFAULT_EXPLORER_FILTERS.openSource,
      loader: rawLoader || null,
      gameVersion: rawVersion || null,
      index: rawSort && VALID_SORTS.has(rawSort) ? rawSort : DEFAULT_EXPLORER_FILTERS.index,
      order: rawOrder === 'asc' ? 'asc' : 'desc',
      limit: VALID_LIMITS.has(rawLimit) ? rawLimit : DEFAULT_EXPLORER_FILTERS.limit,
      preset: rawPreset && DISCOVERY_PRESET_IDS.has(rawPreset) ? rawPreset : DEFAULT_EXPLORER_FILTERS.preset,
      omittedFacets: rawOmit ? rawOmit.split(',').filter(Boolean) : [],
      downloads: parseNumericFilter(rawDlMin, rawDlMax),
      follows: parseNumericFilter(rawFlMin, rawFlMax),
      updatedWithinDays: parseUpdatedWithinDays(rawUpdated),
    }),
    [
      urlQuery,
      rawType,
      rawEnvironment,
      rawOpenSource,
      rawLoader,
      rawVersion,
      rawPreset,
      rawOmit,
      rawDlMin,
      rawDlMax,
      rawFlMin,
      rawFlMax,
      rawUpdated,
      rawSort,
      rawOrder,
      rawLimit,
    ]
  );

  const loaderTags = useModrinthLoaderTags();
  const gameVersionTags = useModrinthGameVersionTags();
  const { latestRelease, isLoading: isVersionTagsLoading, error: latestReleaseError } = useModrinthLatestGameVersion();
  const versionTagsError = gameVersionTags.error ?? latestReleaseError;
  const recentReleases = useMemo(
    () => getRecentStableReleases(gameVersionTags.releases, PORT_CANDIDATE_RECENT_RELEASES),
    [gameVersionTags.releases]
  );
  const gameVersionOptions = useMemo(() => {
    const options = gameVersionTags.releases.map((tag) => ({ value: tag.version, label: tag.version }));
    if (filters.gameVersion && !options.some((option) => option.value === filters.gameVersion)) {
      options.unshift({ value: filters.gameVersion, label: filters.gameVersion });
    }
    return options;
  }, [gameVersionTags.releases, filters.gameVersion]);

  const loaderOptions = useMemo(() => {
    if (!['mod', 'modpack', 'plugin', 'shader'].includes(filters.projectType)) {
      return [];
    }

    return getLoaderNamesForType(loaderTags.data ?? undefined, filters.projectType as LoaderProjectType)
      .sort((a, b) => getPlatformLabel(a).localeCompare(getPlatformLabel(b)))
      .map((name) => ({ value: name, label: getPlatformLabel(name) }));
  }, [loaderTags.data, filters.projectType]);

  const activeFilters = useMemo<ExplorerFiltersState>(() => {
    if (!filters.loader || loaderTags.isLoading || loaderOptions.some((option) => option.value === filters.loader)) {
      return filters;
    }
    return { ...filters, loader: null };
  }, [filters, loaderTags.isLoading, loaderOptions]);

  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setDraftQuery(null);
  }

  const displayedQuery = draftQuery ?? urlQuery;

  function handleFiltersChange(next: ExplorerFiltersState) {
    if (next.query !== displayedQuery) {
      setDraftQuery(next.query);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        router.replace(buildExplorerUrl({ ...activeFilters, query: next.query }, 1), { scroll: false });
      }, 500);
      return;
    }

    router.replace(buildExplorerUrl(next, 1), { scroll: false });
  }

  function handlePageChange(nextPage: number) {
    router.replace(buildExplorerUrl(activeFilters, nextPage), { scroll: false });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <Heading level={1} className="text-2xl font-semibold">
          {t('explorer.title')}
        </Heading>
        <Text variant="small" muted>
          {t('explorer.description')}
        </Text>
      </div>

      <SearchFilters
        value={{ ...activeFilters, query: displayedQuery }}
        onChange={handleFiltersChange}
        loaderOptions={loaderOptions}
        gameVersionOptions={gameVersionOptions}
        latestRelease={latestRelease}
        recentReleases={recentReleases}
      />

      <ProjectList
        filters={activeFilters}
        page={page}
        onPageChange={handlePageChange}
        onFiltersChange={handleFiltersChange}
        latestRelease={latestRelease}
        recentReleases={recentReleases}
        isVersionTagsLoading={isVersionTagsLoading}
        versionTagsError={versionTagsError}
      />
    </div>
  );
}
