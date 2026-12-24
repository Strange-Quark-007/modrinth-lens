'use client';

import { FilterGroup } from '@/components/filters/filter-group';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { LatestReleaseInfo } from '@/lib/version-support';

import { numericFiltersEqual, rangeToNumericFilter } from '../custom-filters';
import { getDiscoveryPresetDescription, getDiscoveryPresetNegations } from '../discovery-presets';
import { DISCOVERY_PRESETS, type DiscoveryPresetDefinition, type DiscoveryPresetId } from '../discovery-presets.config';
import { DEFAULT_EXPLORER_FILTERS, type ExplorerFiltersState } from '../explorer-filters';

interface DiscoveryPresetsBarProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
  latestRelease: LatestReleaseInfo | null;
}

/** One-click discovery preset buttons with dynamic descriptions. */
export function DiscoveryPresetsBar({ value, onChange, latestRelease }: DiscoveryPresetsBarProps) {
  const { t } = useT();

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
      createdAge: null,
      updatedAge: null,
    });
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

  return (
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
  );
}
