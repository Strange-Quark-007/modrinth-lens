'use client';

import { Search, X } from 'lucide-react';
import { useState } from 'react';

import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { LatestReleaseInfo } from '@/lib/version-support';
import type { OpenSourceFilter, ProjectEnvironmentFilter, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import { numericFiltersEqual, rangeToNumericFilter } from './custom-filters';
import {
  getDiscoveryPresetAppliedFilters,
  getDiscoveryPresetDescription,
  getDiscoveryPresetNegations,
} from './discovery-presets';
import { DISCOVERY_PRESETS, type DiscoveryPresetDefinition, type DiscoveryPresetId } from './discovery-presets.config';
import { DEFAULT_EXPLORER_FILTERS, type ExplorerFiltersState } from './explorer-filters';
import { FilterSelect, type FilterSelectOption } from './filter-select';
import { NumericRangeInput } from './numeric-range-input';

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
  gameVersionOptions,
  latestRelease,
}: SearchFiltersProps) {
  const { t } = useT();
  const activePreset = DISCOVERY_PRESETS.find((preset) => preset.id === value.preset);
  const [gameVersionSearch, setGameVersionSearch] = useState('');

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
  const openSourceOptions: FilterSelectOption<OpenSourceFilter>[] = [
    { value: 'all', label: t('explorer.source.all') },
    { value: 'open', label: t('explorer.source.open') },
    { value: 'closed', label: t('explorer.source.closed') },
  ];
  const orderOptions: FilterSelectOption<'desc' | 'asc'>[] = [
    { value: 'desc', label: t('explorer.order.descending') },
    { value: 'asc', label: t('explorer.order.ascending') },
  ];

  const loaderItems: FilterSelectOption<string>[] = [{ value: 'all', label: t('label.allLoaders') }, ...loaderOptions];
  const gameVersionItems: FilterSelectOption<string>[] = [
    { value: 'all', label: t('label.allGameVersions') },
    ...gameVersionOptions,
  ];
  const normalizedGameVersionSearch = gameVersionSearch.trim().toLowerCase();
  const visibleGameVersionItems = normalizedGameVersionSearch
    ? gameVersionItems.filter(
        (option) => option.value === 'all' || option.label.toLowerCase().includes(normalizedGameVersionSearch)
      )
    : gameVersionItems;

  function handlePresetToggle(presetId: DiscoveryPresetId) {
    const preset = DISCOVERY_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    const isActive = value.preset === presetId;
    if (isActive) {
      // Remove only what the preset still owns. User tweaks stay.
      onChange({
        ...value,
        preset: null,
        omittedFacets: [],
        index: value.index === preset.defaultIndex ? DEFAULT_EXPLORER_FILTERS.index : value.index,
        downloads: numericFiltersEqual(value.downloads, rangeToNumericFilter(preset.downloads))
          ? null
          : value.downloads,
        follows: numericFiltersEqual(value.follows, rangeToNumericFilter(preset.follows)) ? null : value.follows,
      });
      return;
    }

    onChange({
      ...value,
      preset: presetId,
      omittedFacets: [],
      index: preset.defaultIndex,
      downloads: rangeToNumericFilter(preset.downloads),
      follows: rangeToNumericFilter(preset.follows),
      updatedWithinDays: null,
    });
  }

  function removeNegation(facet: string) {
    if (!value.omittedFacets.includes(facet)) {
      onChange({ ...value, omittedFacets: [...value.omittedFacets, facet] });
    }
  }

  function describePreset(preset: DiscoveryPresetDefinition): string {
    const omittedFacets = value.preset === preset.id ? value.omittedFacets : [];
    const activeNegations = getDiscoveryPresetNegations(preset.id).filter(
      (negation) => !omittedFacets.includes(negation.facet)
    );
    const exclusion =
      activeNegations.length > 0
        ? t('explorer.presetDesc.excludes', {
            items: activeNegations.map((negation) => t(negation.labelKey)).join(', '),
          })
        : '';
    const { descriptionKey, params } = getDiscoveryPresetDescription(preset, latestRelease, exclusion);
    return t(descriptionKey, params);
  }

  const presetDescription = activePreset ? describePreset(activePreset) : null;
  const activeNegations = activePreset
    ? getDiscoveryPresetNegations(activePreset.id).filter((negation) => !value.omittedFacets.includes(negation.facet))
    : [];
  const activePresetFilters = activePreset ? getDiscoveryPresetAppliedFilters(activePreset.id, latestRelease) : [];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <FilterSelect
          value={value.gameVersion ?? 'all'}
          options={gameVersionItems}
          visibleOptions={visibleGameVersionItems}
          disabled={gameVersionOptions.length === 0}
          ariaLabel={t('aria.gameVersion')}
          label={t('label.gameVersion')}
          className="w-56"
          contentClassName="max-h-80"
          onOpenChange={(open) => {
            if (!open) {
              setGameVersionSearch('');
            }
          }}
          onChange={(next) => onChange({ ...value, gameVersion: next === 'all' ? null : next })}
          header={
            <div className="sticky top-0 z-10 bg-popover p-1">
              <Input
                value={gameVersionSearch}
                onChange={(e) => setGameVersionSearch(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder={t('explorer.filters.gameVersionPlaceholder')}
                aria-label={t('aria.searchGameVersions')}
                className="h-8 text-sm md:text-sm"
              />
            </div>
          }
        />

        <FilterSelect
          value={value.environment}
          options={environmentOptions}
          ariaLabel={t('aria.environment')}
          label={t('label.environment')}
          onChange={(next) => onChange({ ...value, environment: next })}
        />

        <FilterSelect
          value={value.projectType}
          options={projectTypeOptions}
          ariaLabel={t('aria.projectType')}
          label={t('label.type')}
          onChange={(next) => onChange({ ...value, projectType: next, loader: null })}
        />

        {loaderOptions.length > 0 && (
          <FilterSelect
            value={value.loader ?? 'all'}
            options={loaderItems}
            ariaLabel={t('aria.loader')}
            label={t('label.loader')}
            onChange={(next) => onChange({ ...value, loader: next === 'all' ? null : next })}
          />
        )}
      </div>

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

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-xs font-medium text-muted-foreground">{t('explorer.advanced.heading')}</span>
        <NumericRangeInput
          label={t('label.downloads')}
          filter={value.downloads}
          onChange={(next) => onChange({ ...value, downloads: next })}
        />
        <NumericRangeInput
          label={t('label.followers')}
          filter={value.follows}
          onChange={(next) => onChange({ ...value, follows: next })}
        />
        <FilterSelect
          value={value.openSource}
          options={openSourceOptions}
          ariaLabel={t('aria.source')}
          label={t('label.source')}
          className="w-44"
          onChange={(next) => onChange({ ...value, openSource: next })}
        />
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={!value.downloads && !value.follows}
          onClick={() =>
            onChange({
              ...value,
              // With a preset active, clear back to its baseline instead of dropping it.
              downloads: activePreset ? rangeToNumericFilter(activePreset.downloads) : null,
              follows: activePreset ? rangeToNumericFilter(activePreset.follows) : null,
              updatedWithinDays: null,
            })
          }
        >
          {t('explorer.advanced.clear')}
        </Button>
      </div>

      {(activePresetFilters.length > 0 || activeNegations.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-10 gap-y-1.5 text-sm">
          {activePresetFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                {t('explorer.presetFilters.heading')}
              </span>
              {activePresetFilters.map((filter, index) => (
                <span
                  key={`${filter.labelKey}-${index}`}
                  className="inline-flex h-7 items-center rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground"
                >
                  {t(filter.labelKey, filter.labelParams)}
                </span>
              ))}
            </div>
          )}

          {activeNegations.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">{t('explorer.exclusions.heading')}</span>
              {activeNegations.map((negation) => {
                const label = t(negation.labelKey);
                return (
                  <span
                    key={negation.facet}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground"
                  >
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() => removeNegation(negation.facet)}
                      aria-label={t('explorer.constraint.remove', { item: label })}
                      className="inline-flex size-4 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">{t('explorer.quickFilters.heading')}</span>
        {DISCOVERY_PRESETS.map((preset) => {
          const isActive = value.preset === preset.id;
          return (
            <Tooltip key={preset.id}>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="xs"
                    variant={isActive ? 'default' : 'outline'}
                    aria-pressed={isActive}
                    onClick={() => handlePresetToggle(preset.id)}
                  >
                    {t(preset.labelKey)}
                  </Button>
                }
              />
              <TooltipContent>{describePreset(preset)}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      {presetDescription && (
        <Text variant="small" muted>
          {presetDescription}
        </Text>
      )}
    </div>
  );
}
