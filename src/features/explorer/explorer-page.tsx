'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthCategoryTags, useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthGameVersionTags, useModrinthLatestGameVersion } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { getLoaderNamesForType } from '@/lib/loader-tags';
import type { LoaderProjectType } from '@/types/types';

import { buildExplorerUrl, type ExplorerFiltersState, parseExplorerFilters } from './explorer-filters';
import { ProjectList } from './project-list';
import { SearchFilters } from './search-filters';

/**
 * Explorer route content: URL-synced filters, search, and paginated project list.
 */
export function ExplorerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useT();

  const { filters, page } = useMemo(() => parseExplorerFilters(searchParams), [searchParams]);
  const urlQuery = filters.query;

  const loaderTags = useModrinthLoaderTags();
  const categoryTags = useModrinthCategoryTags();
  const gameVersionTags = useModrinthGameVersionTags();
  const { latestRelease, isLoading: isVersionTagsLoading, error: latestReleaseError } = useModrinthLatestGameVersion();
  const versionTagsError = gameVersionTags.error ?? latestReleaseError;
  const gameVersionOptions = useMemo(() => {
    const options = gameVersionTags.releases.map((tag) => ({ value: tag.version, label: tag.version }));
    for (const v of filters.gameVersions) {
      if (!options.some((option) => option.value === v)) {
        options.unshift({ value: v, label: v });
      }
    }
    return options;
  }, [gameVersionTags.releases, filters.gameVersions]);

  const loaderOptions = useMemo(() => {
    if (!['mod', 'modpack', 'plugin', 'shader'].includes(filters.projectType)) {
      return [];
    }

    return getLoaderNamesForType(loaderTags.data ?? undefined, filters.projectType as LoaderProjectType)
      .sort((a, b) => getPlatformLabel(a).localeCompare(getPlatformLabel(b)))
      .map((name) => ({ value: name, label: getPlatformLabel(name) }));
  }, [loaderTags.data, filters.projectType]);

  const categoryOptions = useMemo(() => {
    if (filters.projectType === 'all' || !categoryTags.data) {
      return [];
    }

    return categoryTags.data
      .filter((tag) => tag.project_type === filters.projectType)
      .map((tag) => ({
        value: tag.name,
        label: tag.name
          .split('-')
          .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
          .join(' '),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [categoryTags.data, filters.projectType]);

  const activeFilters = useMemo<ExplorerFiltersState>(() => {
    const validLoader =
      !filters.loader || loaderTags.isLoading || loaderOptions.some((option) => option.value === filters.loader);
    const filteredCategories = categoryTags.isLoading
      ? filters.categories
      : filters.categories.filter((cat) => categoryOptions.some((option) => option.value === cat));
    const filteredExcludeCategories = categoryTags.isLoading
      ? filters.excludeCategories
      : filters.excludeCategories.filter((cat) => categoryOptions.some((option) => option.value === cat));

    if (
      validLoader &&
      filteredCategories.length === filters.categories.length &&
      filteredExcludeCategories.length === filters.excludeCategories.length
    ) {
      return filters;
    }
    return {
      ...filters,
      loader: validLoader ? filters.loader : null,
      categories: filteredCategories,
      excludeCategories: filteredExcludeCategories,
    };
  }, [filters, loaderTags.isLoading, loaderOptions, categoryTags.isLoading, categoryOptions]);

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
        categoryOptions={categoryOptions}
        gameVersionOptions={gameVersionOptions}
        latestRelease={latestRelease}
      />

      <ProjectList
        filters={activeFilters}
        page={page}
        onPageChange={handlePageChange}
        onFiltersChange={handleFiltersChange}
        latestRelease={latestRelease}
        isVersionTagsLoading={isVersionTagsLoading}
        versionTagsError={versionTagsError}
      />
    </div>
  );
}
