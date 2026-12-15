'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useT } from '@/i18n/utils';
import { getLoaderNamesForType } from '@/lib/loader-tags';
import type { LoaderProjectType, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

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
const VALID_SORTS = new Set<SearchSortIndex>(['downloads', 'follows', 'newest', 'updated', 'relevance']);
const VALID_LIMITS = new Set([10, 20, 50]);

function buildExplorerUrl(filters: ExplorerFiltersState, page: number): string {
  const params = new URLSearchParams();
  if (filters.query) {
    params.set('query', filters.query);
  }
  if (filters.projectType !== DEFAULT_EXPLORER_FILTERS.projectType) {
    params.set('type', filters.projectType);
  }
  if (filters.loader) {
    params.set('loader', filters.loader);
  }
  if (filters.index !== DEFAULT_EXPLORER_FILTERS.index) {
    params.set('sort', filters.index);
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
  const rawLoader = searchParams.get('loader');
  const rawSort = searchParams.get('sort') as SearchSortIndex | null;
  const rawLimit = Number(searchParams.get('limit'));
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const filters = useMemo<ExplorerFiltersState>(
    () => ({
      query: urlQuery,
      projectType: rawType && VALID_TYPES.has(rawType) ? rawType : DEFAULT_EXPLORER_FILTERS.projectType,
      loader: rawLoader || null,
      index: rawSort && VALID_SORTS.has(rawSort) ? rawSort : DEFAULT_EXPLORER_FILTERS.index,
      limit: VALID_LIMITS.has(rawLimit) ? rawLimit : DEFAULT_EXPLORER_FILTERS.limit,
    }),
    [urlQuery, rawType, rawLoader, rawSort, rawLimit]
  );

  const loaderTags = useModrinthLoaderTags();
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
      />

      <ProjectList filters={activeFilters} page={page} onPageChange={handlePageChange} />
    </div>
  );
}
