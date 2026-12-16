import { getHourlyUnixBucket } from '@/hooks/modrinth/client';

import { DISCOVERY_THRESHOLDS, type DiscoveryPresetId, type PresetNumericRange } from './discovery-presets';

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
 * Intersect the catalog download tiers with a preset's download range.
 * Tiers outside the preset range are omitted; partially overlapping tiers are clamped.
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

export const CONTEXTUAL_UPDATED_DAYS = [7, 30, 90] as const;

// Freshness chips only narrow an existing update window. Popular but Inactive
// requires stale projects, so a "recently updated" filter would always be empty.
const PRESET_UPDATED_WINDOW_DAYS: Partial<Record<DiscoveryPresetId, number>> = {
  'early-traction': DISCOVERY_THRESHOLDS.earlyTractionMaxAgeDays,
  underfollowed: DISCOVERY_THRESHOLDS.underfollowedActiveDays,
  'old-but-active': DISCOVERY_THRESHOLDS.activeUpdatedDays,
  'cross-loader-stalwarts': DISCOVERY_THRESHOLDS.crossLoaderActiveDays,
  'port-candidates': DISCOVERY_THRESHOLDS.portActiveDays,
};

export function getContextualUpdatedOptions(preset: DiscoveryPresetId | null | undefined): number[] {
  if (!preset || preset === 'popular-inactive') {
    return [];
  }

  const windowDays = PRESET_UPDATED_WINDOW_DAYS[preset];
  return CONTEXTUAL_UPDATED_DAYS.filter((days) => windowDays === undefined || days < windowDays);
}

export function parseUpdatedWithinDays(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const days = Number(raw);
  return (CONTEXTUAL_UPDATED_DAYS as readonly number[]).includes(days) ? days : null;
}

export function getUpdatedWithinFacet(nowMs: number, days: number): string {
  return `modified_timestamp >= ${getHourlyUnixBucket(nowMs, days * 24 * 3600)}`;
}
