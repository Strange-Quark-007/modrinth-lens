import { getHourlyUnixBucket } from '@/hooks/modrinth/client';

import type { NumericFilter } from './custom-filters';
import type { PresetNumericRange } from './discovery-presets.config';

/** Download tier adjusted to a preset's numeric bounds. */
export interface ContextualDownloadTier {
  id: string;
  min: number;
  max: number | null;
  labelMin: number;
  labelMax: number | null;
}

interface BaseDownloadTier {
  id: string;
  min: number;
  max: number | null;
  displayMax: number | null;
}

const BASE_DOWNLOAD_TIERS: readonly BaseDownloadTier[] = [
  { id: '100-1k', min: 100, max: 999, displayMax: 1_000 },
  { id: '1k-10k', min: 1_000, max: 9_999, displayMax: 10_000 },
  { id: '10k-50k', min: 10_000, max: 49_999, displayMax: 50_000 },
  { id: '50k-100k', min: 50_000, max: 99_999, displayMax: 100_000 },
  { id: '100k-plus', min: 100_000, max: null, displayMax: null },
];

/**
 * Clamp the base download tiers to a preset's download range and drop empty tiers.
 *
 * @param range - Preset download bounds.
 */
export function getContextualDownloadTiers(range?: PresetNumericRange): ContextualDownloadTier[] {
  const presetMin = range?.min ?? 0;
  const presetMax = range?.max ?? null;

  const tiers: ContextualDownloadTier[] = [];
  for (const tier of BASE_DOWNLOAD_TIERS) {
    const min = Math.max(tier.min, presetMin);
    const max =
      tier.max === null && presetMax === null
        ? null
        : Math.min(tier.max ?? Number.POSITIVE_INFINITY, presetMax ?? Number.POSITIVE_INFINITY);
    if (max !== null && min >= max) {
      continue;
    }

    const labelMax = max === null ? null : max === tier.max ? tier.displayMax : max;

    tiers.push({
      id: tier.id,
      min,
      max,
      labelMin: min,
      labelMax,
    });
  }

  return tiers;
}

const DAY_SECONDS = 24 * 3600;

/** Timestamp field that an age range applies to. */
export type AgeField = 'created_timestamp' | 'modified_timestamp';

/**
 * Build timestamp facets from an age range in days.
 *
 * @param field - Timestamp facet field.
 * @param filter - Minimum and maximum age in days.
 * @param nowMs - Current time in milliseconds.
 */
export function getAgeRangeFacets(
  field: AgeField,
  filter: NumericFilter | null,
  nowMs: number | undefined
): string[][] {
  if (!filter || nowMs === undefined) {
    return [];
  }

  const facets: string[][] = [];
  const min = Number(filter.min);
  if (filter.min.trim() !== '' && Number.isFinite(min) && min >= 0) {
    facets.push([`${field} <= ${getHourlyUnixBucket(nowMs, min * DAY_SECONDS)}`]);
  }

  const max = Number(filter.max);
  if (filter.max.trim() !== '' && Number.isFinite(max) && max >= 0) {
    facets.push([`${field} >= ${getHourlyUnixBucket(nowMs, max * DAY_SECONDS)}`]);
  }

  return facets;
}
