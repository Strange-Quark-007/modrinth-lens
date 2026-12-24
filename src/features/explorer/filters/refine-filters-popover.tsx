'use client';

import { cn } from 'cn';
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';

import { FilterGroup } from '@/components/filters/filter-group';
import type { FilterSelectOption } from '@/components/filters/filter-select';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useT } from '@/i18n/utils';
import type { LatestReleaseInfo } from '@/lib/version-support';
import type { OpenSourceFilter } from '@/types/types';

import { type NumericFilter, numericFiltersEqual, rangeToNumericFilter } from '../custom-filters';
import {
  type DiscoveryFilterTag,
  getDiscoveryPresetAppliedFilters,
  getDiscoveryPresetNegations,
} from '../discovery-presets';
import { DISCOVERY_PRESETS } from '../discovery-presets.config';
import { DEFAULT_EXPLORER_FILTERS, type ExplorerFiltersState } from '../explorer-filters';
import { formatMetricRangeSummary } from '../range-slider-stops';

import { DOWNLOADS_STOPS, FOLLOWERS_STOPS, MetricRangeSlider } from './metric-range-slider';
import { TimeRangeSlider } from './time-range-slider';

interface RefineDraft {
  openSource: OpenSourceFilter;
  downloads: NumericFilter | null;
  follows: NumericFilter | null;
  createdAge: NumericFilter | null;
  updatedAge: NumericFilter | null;
  omitCreated: boolean;
  omitUpdated: boolean;
}

interface RefineFiltersPopoverProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
  latestRelease: LatestReleaseInfo | null;
}

/** Popover for time/metric/license filters plus removable chips for active constraints. */
export function RefineFiltersPopover({ value, onChange, latestRelease }: RefineFiltersPopoverProps) {
  const { t } = useT();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<RefineDraft | null>(null);

  const activePreset = DISCOVERY_PRESETS.find((preset) => preset.id === value.preset);
  const openSourceOptions: FilterSelectOption<OpenSourceFilter>[] = [
    { value: 'all', label: t('explorer.source.all') },
    { value: 'open', label: t('explorer.source.open') },
    { value: 'closed', label: t('explorer.source.closed') },
  ];

  const currentRefine: RefineDraft = draft ?? {
    openSource: value.openSource,
    downloads: value.downloads,
    follows: value.follows,
    createdAge: value.createdAge,
    updatedAge: value.updatedAge,
    omitCreated: false,
    omitUpdated: false,
  };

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
  );
}
