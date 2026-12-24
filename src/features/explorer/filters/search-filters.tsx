'use client';

import { Search } from 'lucide-react';
import { useState } from 'react';

import { FilterGroup } from '@/components/filters/filter-group';
import { FilterMultiSelect } from '@/components/filters/filter-multi-select';
import { FilterSelect, type FilterSelectOption } from '@/components/filters/filter-select';
import { FilterTriStateSelect } from '@/components/filters/filter-tri-state-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n/utils';
import type { LatestReleaseInfo } from '@/lib/version-support';
import type { ProjectEnvironmentFilter, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import type { ExplorerFiltersState } from '../explorer-filters';

import { DiscoveryPresetsBar } from './discovery-presets-bar';
import { RefineFiltersPopover } from './refine-filters-popover';

const PAGE_SIZE_OPTIONS: FilterSelectOption<string>[] = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

interface SearchFiltersProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
  loaderOptions: FilterSelectOption<string>[];
  categoryOptions: FilterSelectOption<string>[];
  gameVersionOptions: FilterSelectOption<string>[];
  latestRelease: LatestReleaseInfo | null;
}

/**
 * Explorer search, filter, sort, and discovery-preset controls.
 *
 * @param props - Current filter state, change handler, and dynamic options.
 */
export function SearchFilters({
  value,
  onChange,
  loaderOptions,
  categoryOptions,
  gameVersionOptions,
  latestRelease,
}: SearchFiltersProps) {
  const { t } = useT();
  const [gameVersionSearch, setGameVersionSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');

  const projectTypeOptions: FilterSelectOption<ProjectTypeFilter>[] = [
    { value: 'all', label: t('categories.all') },
    { value: 'mod', label: t('categories.mod') },
    { value: 'modpack', label: t('categories.modpack') },
    { value: 'resourcepack', label: t('categories.resourcepack') },
    { value: 'shader', label: t('categories.shader') },
    { value: 'plugin', label: t('categories.plugin') },
    { value: 'datapack', label: t('categories.datapack') },
  ];

  const sortOptions: FilterSelectOption<SearchSortIndex>[] = [
    { value: 'downloads', label: t('label.downloads') },
    { value: 'follows', label: t('label.followers') },
    { value: 'newest', label: t('label.recentlyPublished') },
    { value: 'updated', label: t('label.recentlyUpdated') },
    { value: 'relevance', label: t('label.relevance') },
  ];
  const environmentOptions: FilterSelectOption<ProjectEnvironmentFilter>[] = [
    { value: 'all', label: t('explorer.environment.all') },
    { value: 'client', label: t('explorer.environment.client') },
    { value: 'server', label: t('explorer.environment.server') },
    { value: 'client-only', label: t('explorer.environment.clientOnly') },
    { value: 'server-only', label: t('explorer.environment.serverOnly') },
  ];
  const orderOptions: FilterSelectOption<'desc' | 'asc'>[] = [
    { value: 'desc', label: t('explorer.order.descending') },
    { value: 'asc', label: t('explorer.order.ascending') },
  ];

  const isPluginType = value.projectType === 'plugin';
  const loaderLabel = isPluginType ? t('label.platform') : t('label.loader');
  const loaderAriaLabel = isPluginType ? t('aria.platform') : t('aria.loader');
  const loaderPlaceholder = isPluginType ? t('label.allPlatforms') : t('label.allLoaders');
  const normalizedCategorySearch = categorySearch.trim().toLowerCase();
  const visibleCategoryOptions = normalizedCategorySearch
    ? categoryOptions.filter((option) => option.label.toLowerCase().includes(normalizedCategorySearch))
    : categoryOptions;
  const normalizedGameVersionSearch = gameVersionSearch.trim().toLowerCase();
  const visibleGameVersionOptions = normalizedGameVersionSearch
    ? gameVersionOptions.filter((option) => option.label.toLowerCase().includes(normalizedGameVersionSearch))
    : gameVersionOptions;

  return (
    <div className="space-y-4">
      <FilterGroup label={t('explorer.group.scope')}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <FilterMultiSelect
            value={value.gameVersions}
            options={gameVersionOptions}
            visibleOptions={visibleGameVersionOptions}
            disabled={gameVersionOptions.length === 0}
            ariaLabel={t('aria.gameVersion')}
            label={t('label.gameVersion')}
            placeholder={t('label.allGameVersions')}
            className="min-w-48 flex-1"
            contentClassName="max-h-80"
            onOpenChange={(open) => {
              if (!open) {
                setGameVersionSearch('');
              }
            }}
            onChange={(next) => onChange({ ...value, gameVersions: next })}
            header={
              <div className="sticky top-0 z-10 mb-1 flex items-center gap-1 border-b border-border bg-popover p-1.5">
                <Input
                  value={gameVersionSearch}
                  onChange={(e) => setGameVersionSearch(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={t('explorer.filters.gameVersionPlaceholder')}
                  aria-label={t('aria.searchGameVersions')}
                  className="h-8 text-sm md:text-sm"
                />
                {value.gameVersions.length > 0 && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => onChange({ ...value, gameVersions: [] })}
                    className="h-8 shrink-0 px-2 text-xs"
                  >
                    {t('explorer.advanced.clear')}
                  </Button>
                )}
              </div>
            }
          />

          <FilterSelect
            value={value.environment}
            options={environmentOptions}
            ariaLabel={t('aria.environment')}
            label={t('label.environment')}
            className="min-w-40 flex-1"
            onChange={(next) => onChange({ ...value, environment: next })}
          />

          <FilterSelect
            value={value.projectType}
            options={projectTypeOptions}
            ariaLabel={t('aria.projectType')}
            label={t('label.type')}
            className="min-w-40 flex-1"
            onChange={(next) =>
              onChange({ ...value, projectType: next, loaders: [], categories: [], excludeCategories: [] })
            }
          />

          <FilterMultiSelect
            value={value.loaders}
            options={loaderOptions}
            disabled={loaderOptions.length === 0}
            ariaLabel={loaderAriaLabel}
            label={loaderLabel}
            placeholder={loaderPlaceholder}
            className="min-w-40 flex-1"
            onChange={(next) => onChange({ ...value, loaders: next })}
          />

          <FilterTriStateSelect
            include={value.categories}
            exclude={value.excludeCategories}
            options={categoryOptions}
            visibleOptions={visibleCategoryOptions}
            disabled={categoryOptions.length === 0}
            ariaLabel={t('aria.category')}
            label={t('label.category')}
            placeholder={t('label.allCategories')}
            className="min-w-48 flex-1"
            contentClassName="max-h-80"
            onOpenChange={(open) => {
              if (!open) {
                setCategorySearch('');
              }
            }}
            onChange={(nextInclude, nextExclude) =>
              onChange({ ...value, categories: nextInclude, excludeCategories: nextExclude })
            }
            header={
              <div className="sticky top-0 z-10 mb-1 flex items-center gap-1 border-b border-border bg-popover p-1.5">
                <Input
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={t('explorer.filters.categoryPlaceholder')}
                  aria-label={t('aria.searchCategories')}
                  className="h-8 text-sm md:text-sm"
                />
                {(value.categories.length > 0 || value.excludeCategories.length > 0) && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => onChange({ ...value, categories: [], excludeCategories: [] })}
                    className="h-8 shrink-0 px-2 text-xs"
                  >
                    {t('explorer.advanced.clear')}
                  </Button>
                )}
              </div>
            }
          />
        </div>
      </FilterGroup>

      <FilterGroup label={t('explorer.group.results')}>
        <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center">
          <div className="relative w-full sm:min-w-48 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={value.query}
              onChange={(e) => onChange({ ...value, query: e.target.value })}
              placeholder={t('explorer.filters.searchPlaceholder')}
              aria-label={t('aria.searchProjects')}
              className="pl-8 text-sm md:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              value={value.index}
              options={sortOptions}
              ariaLabel={t('aria.sortBy')}
              label={t('label.sort')}
              onChange={(next) =>
                onChange({
                  ...value,
                  index: next,
                  order: next === 'relevance' ? 'desc' : value.order,
                })
              }
            />

            <FilterSelect
              value={value.order}
              options={orderOptions}
              disabled={value.index === 'relevance'}
              ariaLabel={t('aria.sortOrder')}
              label={t('label.order')}
              className="w-48"
              onChange={(next) => onChange({ ...value, order: next })}
            />

            <FilterSelect
              value={String(value.limit)}
              options={PAGE_SIZE_OPTIONS}
              ariaLabel={t('aria.resultsPerPage')}
              label={t('label.limit')}
              className="w-32"
              onChange={(next) => onChange({ ...value, limit: Number(next) })}
            />
          </div>
        </div>
      </FilterGroup>

      <RefineFiltersPopover value={value} onChange={onChange} latestRelease={latestRelease} />

      <DiscoveryPresetsBar value={value} onChange={onChange} latestRelease={latestRelease} />
    </div>
  );
}
