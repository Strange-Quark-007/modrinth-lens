'use client';

import { Search, X } from 'lucide-react';
import { useState } from 'react';

import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import { formatFullNumber } from '@/lib/format';
import type { LatestReleaseInfo, MinecraftRelease } from '@/lib/version-support';
import type { OpenSourceFilter, ProjectEnvironmentFilter, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import type { NumericFilter } from './custom-filters';
import {
  DISCOVERY_DOWNLOAD_THRESHOLDS,
  DISCOVERY_FOLLOWER_THRESHOLDS,
  DISCOVERY_PRESETS,
  DISCOVERY_THRESHOLDS,
  type DiscoveryPresetDefinition,
  type DiscoveryPresetId,
  getDiscoveryPresetAppliedFilters,
  getDiscoveryPresetNegations,
  getRecentVersionsLabel,
  type PresetNumericRange,
} from './discovery-presets';

export interface ExplorerFiltersState {
  query: string;
  projectType: ProjectTypeFilter;
  environment: ProjectEnvironmentFilter;
  openSource: OpenSourceFilter;
  loader: string | null;
  gameVersion: string | null;
  index: SearchSortIndex;
  order: 'desc' | 'asc';
  limit: number;
  preset: DiscoveryPresetId | null;
  omittedFacets: string[];
  downloads: NumericFilter | null;
  follows: NumericFilter | null;
  updatedWithinDays: number | null;
}

export const DEFAULT_EXPLORER_FILTERS: ExplorerFiltersState = {
  query: '',
  projectType: 'all',
  environment: 'all',
  openSource: 'all',
  loader: null,
  gameVersion: null,
  index: 'newest',
  order: 'desc',
  limit: 20,
  preset: null,
  omittedFacets: [],
  downloads: null,
  follows: null,
  updatedWithinDays: null,
};

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

interface NumericRangeInputProps {
  label: string;
  filter: NumericFilter | null;
  onChange: (next: NumericFilter | null) => void;
}

function NumericRangeInput({ label, filter, onChange }: NumericRangeInputProps) {
  const { t } = useT();
  const [min, setMin] = useState(filter?.min ?? '');
  const [max, setMax] = useState(filter?.max ?? '');
  const [prevFilter, setPrevFilter] = useState(filter);

  if (filter !== prevFilter) {
    setPrevFilter(filter);
    setMin(filter?.min ?? '');
    setMax(filter?.max ?? '');
  }

  function commit(nextMin: string, nextMax: string) {
    onChange(nextMin.trim() || nextMax.trim() ? { min: nextMin, max: nextMax } : null);
  }

  return (
    <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-card px-2.5 text-sm shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      <span className="shrink-0 pr-1 text-muted-foreground">{label}:</span>
      <span className="shrink-0 text-xs text-muted-foreground">{t('explorer.advanced.min')}</span>
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={min}
        onChange={(e) => {
          setMin(e.target.value);
          commit(e.target.value, max);
        }}
        aria-label={`${label} ${t('explorer.advanced.min')}`}
        className="h-7 w-28 rounded-sm border-0 bg-muted/50 px-2 shadow-none focus-visible:ring-0"
      />
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <span className="shrink-0 text-xs text-muted-foreground">{t('explorer.advanced.max')}</span>
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={max}
        onChange={(e) => {
          setMax(e.target.value);
          commit(min, e.target.value);
        }}
        aria-label={`${label} ${t('explorer.advanced.max')}`}
        className="h-7 w-28 rounded-sm border-0 bg-muted/50 px-2 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}

interface SearchFiltersProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
  loaderOptions: SelectOption<string>[];
  gameVersionOptions: SelectOption<string>[];
  latestRelease: LatestReleaseInfo | null;
  recentReleases: readonly MinecraftRelease[];
}

export function SearchFilters({
  value,
  onChange,
  loaderOptions,
  gameVersionOptions,
  latestRelease,
  recentReleases,
}: SearchFiltersProps) {
  const { t } = useT();
  const activePreset = DISCOVERY_PRESETS.find((preset) => preset.id === value.preset);
  const [gameVersionSearch, setGameVersionSearch] = useState('');

  const projectTypeOptions: SelectOption<ProjectTypeFilter>[] = [
    { value: 'all', label: t('categories.all') },
    { value: 'mod', label: t('categories.mod') },
    { value: 'modpack', label: t('categories.modpack') },
    { value: 'resourcepack', label: t('categories.resourcepack') },
    { value: 'shader', label: t('categories.shader') },
    { value: 'plugin', label: t('categories.plugin') },
    { value: 'datapack', label: t('categories.datapack') },
  ];

  const sortOptions: SelectOption<SearchSortIndex>[] = [
    { value: 'downloads', label: t('label.downloads') },
    { value: 'follows', label: t('label.followers') },
    { value: 'newest', label: t('label.recentlyPublished') },
    { value: 'updated', label: t('label.recentlyUpdated') },
    { value: 'relevance', label: t('label.relevance') },
  ];
  const environmentOptions: SelectOption<ProjectEnvironmentFilter>[] = [
    { value: 'all', label: t('explorer.environment.all') },
    { value: 'client', label: t('explorer.environment.client') },
    { value: 'server', label: t('explorer.environment.server') },
    { value: 'client-only', label: t('explorer.environment.clientOnly') },
    { value: 'server-only', label: t('explorer.environment.serverOnly') },
  ];
  const openSourceOptions: SelectOption<OpenSourceFilter>[] = [
    { value: 'all', label: t('explorer.source.all') },
    { value: 'open', label: t('explorer.source.open') },
    { value: 'closed', label: t('explorer.source.closed') },
  ];
  const orderOptions: SelectOption<'desc' | 'asc'>[] = [
    { value: 'desc', label: t('explorer.order.descending') },
    { value: 'asc', label: t('explorer.order.ascending') },
  ];

  const loaderItems: SelectOption<string>[] = [{ value: 'all', label: t('label.allLoaders') }, ...loaderOptions];
  const gameVersionItems: SelectOption<string>[] = [
    { value: 'all', label: t('label.allGameVersions') },
    ...gameVersionOptions,
  ];
  const normalizedGameVersionSearch = gameVersionSearch.trim().toLowerCase();
  const visibleGameVersionItems = normalizedGameVersionSearch
    ? gameVersionItems.filter(
        (option) => option.value === 'all' || option.label.toLowerCase().includes(normalizedGameVersionSearch)
      )
    : gameVersionItems;

  function rangeToFilter(range?: PresetNumericRange): NumericFilter | null {
    if (!range) {
      return null;
    }
    return {
      min: range.min !== undefined ? String(range.min) : '',
      max: range.max !== undefined ? String(range.max) : '',
    };
  }

  function matchesSeededRange(filter: NumericFilter | null, range?: PresetNumericRange): boolean {
    const seeded = rangeToFilter(range);
    return filter !== null && seeded !== null && filter.min === seeded.min && filter.max === seeded.max;
  }

  function handlePresetToggle(presetId: DiscoveryPresetId) {
    const preset = DISCOVERY_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    const isActive = value.preset === presetId;
    if (isActive) {
      onChange({
        ...value,
        preset: null,
        omittedFacets: [],
        downloads: matchesSeededRange(value.downloads, preset.numericFilters?.downloads) ? null : value.downloads,
        follows: matchesSeededRange(value.follows, preset.numericFilters?.follows) ? null : value.follows,
        updatedWithinDays: null,
      });
      return;
    }

    const presetDownloads = rangeToFilter(preset.numericFilters?.downloads);
    const presetFollows = rangeToFilter(preset.numericFilters?.follows);

    onChange({
      ...value,
      preset: presetId,
      omittedFacets: [],
      index: preset.defaultIndex,
      downloads: presetDownloads,
      follows: presetFollows,
      updatedWithinDays: null,
    });
  }

  function removeNegation(facet: string) {
    if (!value.omittedFacets.includes(facet)) {
      onChange({ ...value, omittedFacets: [...value.omittedFacets, facet] });
    }
  }

  function describePreset(preset: DiscoveryPresetDefinition): string {
    const T = DISCOVERY_THRESHOLDS;
    const D = DISCOVERY_DOWNLOAD_THRESHOLDS;
    const F = DISCOVERY_FOLLOWER_THRESHOLDS;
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

    switch (preset.id) {
      case 'early-traction':
        return latestRelease
          ? t(preset.descriptionKey, {
              days: T.earlyTractionMaxAgeDays,
              downloads: formatFullNumber(D.earlyMin),
              follows: formatFullNumber(F.earlyMin),
              version: latestRelease.series,
              exclusion,
            })
          : t('explorer.presetDesc.earlyTractionLatest', {
              days: T.earlyTractionMaxAgeDays,
              downloads: formatFullNumber(D.earlyMin),
              follows: formatFullNumber(F.earlyMin),
              exclusion,
            });
      case 'underfollowed':
        return t(preset.descriptionKey, {
          minAge: T.underfollowedMinAgeDays,
          activeDays: T.underfollowedActiveDays,
          downloadsMin: formatFullNumber(D.underfollowedMin),
          downloadsMax: formatFullNumber(D.underfollowedMax),
          followsMax: formatFullNumber(F.underfollowedMax),
          exclusion,
        });
      case 'niche-favorite':
        return t(preset.descriptionKey, {
          minAge: T.nicheFavoriteMinAgeDays,
          downloadsMax: formatFullNumber(D.nicheMax),
          followsMin: formatFullNumber(F.nicheMin),
          followsMax: formatFullNumber(F.nicheMax),
          exclusion,
        });
      case 'hidden-gems':
        return t(preset.descriptionKey, {
          minAge: T.hiddenGemsMinAgeDays,
          downloadsMin: formatFullNumber(D.gemMin),
          downloadsMax: formatFullNumber(D.gemMax),
          followsMin: formatFullNumber(F.lovedMin),
          followsMax: formatFullNumber(F.gemMax),
          exclusion,
        });
      case 'popular-inactive':
        return t(preset.descriptionKey, {
          days: T.popularInactiveStaleDays,
          downloads: formatFullNumber(D.popularMin),
          exclusion,
        });
      case 'old-but-active':
        return t(preset.descriptionKey, {
          minAge: T.oldButActiveMinAgeDays,
          activeDays: T.activeUpdatedDays,
          downloads: formatFullNumber(D.oldActiveMin),
          exclusion,
        });
      case 'cross-loader-stalwarts':
        return t(preset.descriptionKey, {
          days: T.crossLoaderActiveDays,
          downloads: formatFullNumber(D.stalwartMin),
          exclusion,
        });
      case 'port-candidates': {
        const recentVersions = getRecentVersionsLabel(recentReleases);
        const values = {
          days: T.portActiveDays,
          minDownloads: formatFullNumber(D.portMin),
          maxDownloads: formatFullNumber(D.portMax),
          exclusion,
        };
        return recentVersions
          ? t(preset.descriptionKey, { ...values, versions: recentVersions })
          : t('explorer.presetDesc.portCandidatesLatest', values);
      }
      case 'silent-infrastructure':
        return t(preset.descriptionKey, {
          downloads: formatFullNumber(D.infrastructureMin),
        });
    }
  }

  const presetDescription = activePreset ? describePreset(activePreset) : null;
  const activeNegations = activePreset
    ? getDiscoveryPresetNegations(activePreset.id).filter((negation) => !value.omittedFacets.includes(negation.facet))
    : [];
  const activePresetFilters = activePreset
    ? getDiscoveryPresetAppliedFilters(activePreset.id, latestRelease, recentReleases)
    : [];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Select
          modal={false}
          value={value.gameVersion ?? 'all'}
          items={gameVersionItems}
          disabled={gameVersionOptions.length === 0}
          onOpenChange={(open) => {
            if (!open) {
              setGameVersionSearch('');
            }
          }}
          onValueChange={(next) => {
            if (next) {
              onChange({ ...value, gameVersion: next === 'all' ? null : next });
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.gameVersion')} label={t('label.gameVersion')} className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            align="start"
            alignItemWithTrigger={false}
            className="max-h-80"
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
          >
            {visibleGameVersionItems.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          modal={false}
          value={value.environment}
          items={environmentOptions}
          onValueChange={(next) => {
            if (next) {
              onChange({ ...value, environment: next as ProjectEnvironmentFilter });
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.environment')} label={t('label.environment')} className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {environmentOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          modal={false}
          value={value.projectType}
          items={projectTypeOptions}
          onValueChange={(next) => {
            if (next) {
              onChange({ ...value, projectType: next as ProjectTypeFilter, loader: null });
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.projectType')} label={t('label.type')} className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {projectTypeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {loaderOptions.length > 0 && (
          <Select
            modal={false}
            value={value.loader ?? 'all'}
            items={loaderItems}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, loader: next === 'all' ? null : next });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.loader')} label={t('label.loader')} className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {loaderItems.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
          <Select
            modal={false}
            value={value.index}
            items={sortOptions}
            onValueChange={(next) => {
              if (next) {
                onChange({
                  ...value,
                  index: next as SearchSortIndex,
                  order: next === 'relevance' ? 'desc' : value.order,
                });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.sortBy')} label={t('label.sort')} className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            modal={false}
            value={value.order}
            items={orderOptions}
            disabled={value.index === 'relevance'}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, order: next as 'desc' | 'asc' });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.sortOrder')} label={t('label.order')} className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {orderOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            modal={false}
            value={String(value.limit)}
            items={PAGE_SIZE_OPTIONS}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, limit: Number(next) });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.resultsPerPage')} label={t('label.limit')} className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-xs font-medium text-muted-foreground">{t('explorer.advanced.heading')}</span>
        <NumericRangeInput
          label={t('label.downloads')}
          filter={value.downloads}
          onChange={(next) =>
            onChange({ ...value, downloads: next, preset: null, omittedFacets: [], updatedWithinDays: null })
          }
        />
        <NumericRangeInput
          label={t('label.followers')}
          filter={value.follows}
          onChange={(next) =>
            onChange({ ...value, follows: next, preset: null, omittedFacets: [], updatedWithinDays: null })
          }
        />
        <Select
          modal={false}
          value={value.openSource}
          items={openSourceOptions}
          onValueChange={(next) => {
            if (next) {
              onChange({ ...value, openSource: next as OpenSourceFilter });
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.source')} label={t('label.source')} className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {openSourceOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={!value.downloads && !value.follows}
          onClick={() =>
            onChange({
              ...value,
              downloads: null,
              follows: null,
              preset: null,
              omittedFacets: [],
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
