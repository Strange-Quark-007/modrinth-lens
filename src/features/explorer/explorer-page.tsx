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
  const gameVersionTags = useModrinthGameVersionTags();
  const { latestRelease, isLoading: isVersionTagsLoading, error: latestReleaseError } = useModrinthLatestGameVersion();
  const versionTagsError = gameVersionTags.error ?? latestReleaseError;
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
