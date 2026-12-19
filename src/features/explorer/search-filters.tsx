'use client';

import { cn } from 'cn';
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { LatestReleaseInfo } from '@/lib/version-support';
import type { OpenSourceFilter, ProjectEnvironmentFilter, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import { type NumericFilter, numericFiltersEqual, rangeToNumericFilter } from './custom-filters';
import {
  type DiscoveryFilterTag,
  getDiscoveryPresetAppliedFilters,
  getDiscoveryPresetDescription,
  getDiscoveryPresetNegations,
} from './discovery-presets';
import { DISCOVERY_PRESETS, type DiscoveryPresetDefinition, type DiscoveryPresetId } from './discovery-presets.config';
import { DEFAULT_EXPLORER_FILTERS, type ExplorerFiltersState } from './explorer-filters';
import { FilterMultiSelect } from './filter-multi-select';
import { FilterSelect, type FilterSelectOption } from './filter-select';
import { FilterTriStateSelect } from './filter-tri-state-select';
import { DOWNLOADS_STOPS, FOLLOWERS_STOPS, MetricRangeSlider } from './metric-range-slider';
import { formatMetricRangeSummary } from './range-slider-stops';
import { TimeRangeSlider } from './time-range-slider';

const PAGE_SIZE_OPTIONS: FilterSelectOption<string>[] = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

interface RefineDraft {
  openSource: OpenSourceFilter;
  downloads: NumericFilter | null;
  follows: NumericFilter | null;
  createdAge: NumericFilter | null;
  updatedAge: NumericFilter | null;
  omitCreated: boolean;
  omitUpdated: boolean;
}

interface FilterGroupProps {
  label: string;
  children: ReactNode;
}

function FilterGroup({ label, children }: FilterGroupProps) {
  return (
    <section className="space-y-2" aria-label={label}>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
        <Separator className="flex-1" />
      </div>
      {children}
    </section>
  );
}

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
  const activePreset = DISCOVERY_PRESETS.find((preset) => preset.id === value.preset);
  const [gameVersionSearch, setGameVersionSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<RefineDraft | null>(null);

  const currentRefine: RefineDraft = draft ?? {
    openSource: value.openSource,
    downloads: value.downloads,
    follows: value.follows,
    createdAge: value.createdAge,
    updatedAge: value.updatedAge,
    omitCreated: false,
    omitUpdated: false,
  };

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

  function handlePresetToggle(presetId: DiscoveryPresetId) {
    const preset = DISCOVERY_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }

    setDraft(null);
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
      createdAge: null,
      updatedAge: null,
    });
  }

  function removeNegation(facet: string) {
    if (!value.omittedFacets.includes(facet)) {
      onChange({ ...value, omittedFacets: [...value.omittedFacets, facet] });
    }
  }

  function removePresetTag(tag: DiscoveryFilterTag) {
    if (tag.rule === 'downloads') {
      setDraft(null);
      onChange({ ...value, downloads: null });
      return;
    }
    if (tag.rule === 'follows') {
      setDraft(null);
      onChange({ ...value, follows: null });
      return;
    }
    removeNegation(tag.rule);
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

  function applyRefineFilters() {
    if (!draft) {
      return;
    }

    let omittedFacets = value.omittedFacets;
    if (activePreset) {
      const added: string[] = [];
      if (draft.omitCreated || !numericFiltersEqual(draft.createdAge, value.createdAge)) {
        added.push('created-within', 'created-older-than');
      }
      if (draft.omitUpdated || !numericFiltersEqual(draft.updatedAge, value.updatedAge)) {
        added.push('updated-within', 'updated-older-than');
      }
      if (added.length > 0) {
        omittedFacets = Array.from(new Set([...omittedFacets, ...added]));
      }
    }

    setDraft(null);
    setFiltersOpen(false);
    onChange({
      ...value,
      openSource: draft.openSource,
      downloads: draft.downloads,
      follows: draft.follows,
      createdAge: draft.createdAge,
      updatedAge: draft.updatedAge,
      omittedFacets,
    });
  }

  function resetRefineFilters() {
    setDraft(null);
    onChange({
      ...value,
      openSource: DEFAULT_EXPLORER_FILTERS.openSource,
      downloads: activePreset ? rangeToNumericFilter(activePreset.downloads) : null,
      follows: activePreset ? rangeToNumericFilter(activePreset.follows) : null,
      createdAge: null,
      updatedAge: null,
      omittedFacets: value.omittedFacets.filter(
        (facet) => !['created-within', 'created-older-than', 'updated-within', 'updated-older-than'].includes(facet)
      ),
    });
  }

  const activeNegations = activePreset
    ? getDiscoveryPresetNegations(activePreset.id).filter((negation) => !value.omittedFacets.includes(negation.facet))
    : [];
  const activePresetFilters = activePreset ? getDiscoveryPresetAppliedFilters(activePreset.id, latestRelease) : [];
  const createdOmitted =
    value.omittedFacets.includes('created-within') || value.omittedFacets.includes('created-older-than');
  const updatedOmitted =
    value.omittedFacets.includes('updated-within') || value.omittedFacets.includes('updated-older-than');
  const presetCreatedAge =
    activePreset && !createdOmitted && !draft?.omitCreated
      ? { min: activePreset.createdOlderThanDays, max: activePreset.createdWithinDays }
      : undefined;
  const presetUpdatedAge =
    activePreset && !updatedOmitted && !draft?.omitUpdated
      ? { min: activePreset.updatedOlderThanDays, max: activePreset.updatedWithinDays }
      : undefined;

  const downloadsOverridden = activePreset
    ? !numericFiltersEqual(value.downloads, rangeToNumericFilter(activePreset.downloads))
    : Boolean(value.downloads);
  const followsOverridden = activePreset
    ? !numericFiltersEqual(value.follows, rangeToNumericFilter(activePreset.follows))
    : Boolean(value.follows);

  const committedFilterCount =
    (value.openSource !== DEFAULT_EXPLORER_FILTERS.openSource ? 1 : 0) +
    (downloadsOverridden ? 1 : 0) +
    (followsOverridden ? 1 : 0) +
    (value.createdAge ? 1 : 0) +
    (value.updatedAge ? 1 : 0);

  function formatShortAge(label: string, filter: NumericFilter): string {
    const min = filter.min.trim();
    const max = filter.max.trim();
    if (min && max) {
      return `${label}: ${min}d – ${max}d`;
    }
    if (max) {
      return `${label}: ≤ ${max}d`;
    }
    return `${label}: > ${min}d`;
  }

  function formatShortMetric(label: string, filter: NumericFilter): string {
    const min = filter.min.trim() ? Number(filter.min) : null;
    const max = filter.max.trim() ? Number(filter.max) : null;
    return `${label}: ${formatMetricRangeSummary(
      min !== null && Number.isFinite(min) ? min : null,
      max !== null && Number.isFinite(max) ? max : null,
      t('explorer.environment.all')
    )}`;
  }

  const appliedChips: { key: string; label: string; onRemove: () => void }[] = [];

  if (value.updatedAge) {
    appliedChips.push({
      key: 'updatedAge',
      label: formatShortAge(t('label.updated'), value.updatedAge),
      onRemove: () => {
        setDraft(null);
        onChange({
          ...value,
          updatedAge: null,
          omittedFacets: activePreset
            ? Array.from(new Set([...value.omittedFacets, 'updated-within', 'updated-older-than']))
            : value.omittedFacets,
        });
      },
    });
  }

  if (value.createdAge) {
    appliedChips.push({
      key: 'createdAge',
      label: formatShortAge(t('label.created'), value.createdAge),
      onRemove: () => {
        setDraft(null);
        onChange({
          ...value,
          createdAge: null,
          omittedFacets: activePreset
            ? Array.from(new Set([...value.omittedFacets, 'created-within', 'created-older-than']))
            : value.omittedFacets,
        });
      },
    });
  }

  if (value.downloads) {
    appliedChips.push({
      key: 'downloads',
      label: formatShortMetric(t('label.downloads'), value.downloads),
      onRemove: () => {
        setDraft(null);
        onChange({ ...value, downloads: null });
      },
    });
  }

  if (value.follows) {
    appliedChips.push({
      key: 'follows',
      label: formatShortMetric(t('label.followers'), value.follows),
      onRemove: () => {
        setDraft(null);
        onChange({ ...value, follows: null });
      },
    });
  }

  if (value.openSource !== DEFAULT_EXPLORER_FILTERS.openSource) {
    const label = openSourceOptions.find((opt) => opt.value === value.openSource)?.label ?? value.openSource;
    appliedChips.push({
      key: 'openSource',
      label,
      onRemove: () => {
        setDraft(null);
        onChange({ ...value, openSource: DEFAULT_EXPLORER_FILTERS.openSource });
      },
    });
  }

  for (const tag of activePresetFilters) {
    if (tag.group === 'metrics') {
      continue;
    }
    if ((tag.rule === 'created-within' || tag.rule === 'created-older-than') && value.createdAge) {
      continue;
    }
    if ((tag.rule === 'updated-within' || tag.rule === 'updated-older-than') && value.updatedAge) {
      continue;
    }
    if (value.omittedFacets.includes(tag.rule)) {
      continue;
    }
    appliedChips.push({
      key: `preset-${tag.rule}`,
      label: t(tag.labelKey, tag.labelParams),
      onRemove: () => removePresetTag(tag),
    });
  }

  for (const negation of activeNegations) {
    appliedChips.push({
      key: `negation-${negation.facet}`,
      label: `${t('explorer.exclusions.heading')}: ${t(negation.labelKey)}`,
      onRemove: () => removeNegation(negation.facet),
    });
  }

  const hasPendingChanges =
    draft !== null &&
    (draft.openSource !== value.openSource ||
      draft.omitCreated ||
      draft.omitUpdated ||
      !numericFiltersEqual(draft.downloads, value.downloads) ||
      !numericFiltersEqual(draft.follows, value.follows) ||
      !numericFiltersEqual(draft.createdAge, value.createdAge) ||
      !numericFiltersEqual(draft.updatedAge, value.updatedAge));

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

      <FilterGroup label={t('explorer.filters.more')}>
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  size="sm"
                  variant={filtersOpen || committedFilterCount > 0 ? 'secondary' : 'outline'}
                  className="gap-2 font-normal"
                >
                  <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                  <span>{t('explorer.filters.more')}</span>
                  {committedFilterCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                      {committedFilterCount}
                    </span>
                  )}
                  <ChevronDown
                    className={cn('size-3.5 text-muted-foreground transition-transform', filtersOpen && 'rotate-180')}
                  />
                </Button>
              }
            />
            <PopoverContent align="start" className="w-[min(92vw,48rem)] space-y-4 p-4">
              <FilterGroup label={t('explorer.group.time')}>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <TimeRangeSlider
                    label={t('label.updated')}
                    filter={currentRefine.updatedAge}
                    fallback={presetUpdatedAge}
                    onChange={(next) => setDraft({ ...currentRefine, updatedAge: next, omitUpdated: true })}
                  />
                  <TimeRangeSlider
                    label={t('label.created')}
                    filter={currentRefine.createdAge}
                    fallback={presetCreatedAge}
                    onChange={(next) => setDraft({ ...currentRefine, createdAge: next, omitCreated: true })}
                  />
                </div>
              </FilterGroup>

              <FilterGroup label={t('explorer.group.metrics')}>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <MetricRangeSlider
                    label={t('label.downloads')}
                    filter={currentRefine.downloads}
                    stops={DOWNLOADS_STOPS}
                    minPlaceholder="e.g. 1000"
                    maxPlaceholder="e.g. 50000"
                    onChange={(next) => setDraft({ ...currentRefine, downloads: next })}
                  />
                  <MetricRangeSlider
                    label={t('label.followers')}
                    filter={currentRefine.follows}
                    stops={FOLLOWERS_STOPS}
                    minPlaceholder="e.g. 50"
                    maxPlaceholder="e.g. 5000"
                    onChange={(next) => setDraft({ ...currentRefine, follows: next })}
                  />
                </div>
              </FilterGroup>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {t('label.license')}
                  </span>
                  <div className="inline-flex rounded-md border border-input bg-card p-0.5">
                    {openSourceOptions.map((opt) => {
                      const active = currentRefine.openSource === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDraft({ ...currentRefine, openSource: opt.value })}
                          className={cn(
                            'cursor-pointer rounded-sm px-2.5 py-1 text-xs font-medium transition-colors',
                            active
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={committedFilterCount === 0 && draft === null}
                    onClick={resetRefineFilters}
                  >
                    <RotateCcw className="size-3" />
                    {t('explorer.advanced.clear')}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="default"
                    disabled={!hasPendingChanges}
                    onClick={applyRefineFilters}
                  >
                    {t('explorer.filters.apply')}
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {committedFilterCount > 0 && (
            <Button type="button" size="xs" variant="ghost" onClick={resetRefineFilters}>
              <RotateCcw className="size-3" />
              {t('explorer.filters.reset')}
            </Button>
          )}

          {appliedChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-muted/40 px-2 text-xs text-muted-foreground"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={t('explorer.constraint.remove', { item: chip.label })}
                className="inline-flex size-4 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup label={t('explorer.quickFilters.heading')}>
        <div className="flex flex-wrap items-center gap-1.5">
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
      </FilterGroup>
    </div>
  );
}
