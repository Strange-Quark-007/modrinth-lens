import { getHourlyUnixBucket } from '@/hooks/modrinth/client';

import { type DiscoveryPresetId, getDiscoveryPresetConfig, type PresetNumericRange } from './discovery-presets.config';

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

/** Updated-within day windows offered as contextual sub-filter chips. */
export const CONTEXTUAL_UPDATED_DAYS = [7, 30, 90] as const;

/**
 * List updated-within chip options valid for the active discovery preset.
 *
 * @param preset - Active discovery preset ID.
 */
export function getContextualUpdatedOptions(preset: DiscoveryPresetId | null | undefined): number[] {
  const config = getDiscoveryPresetConfig(preset);
  if (!config || config.contextualUpdatedChips === 'none') {
    return [];
  }

  let windowDays: number | undefined;
  if (config.contextualUpdatedChips === 'from-created-window') {
    windowDays = config.createdWithinDays;
  } else if (config.contextualUpdatedChips === 'from-updated-window') {
    windowDays = config.updatedWithinDays;
  }

  return CONTEXTUAL_UPDATED_DAYS.filter((days) => windowDays === undefined || days < windowDays);
}

/**
 * Parse a URL `updated` parameter into a supported day window.
 *
 * @param raw - Raw URL value or null.
 */
export function parseUpdatedWithinDays(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const days = Number(raw);
  return (CONTEXTUAL_UPDATED_DAYS as readonly number[]).includes(days) ? days : null;
}

/**
 * Build the `modified_timestamp` facet for an updated-within day window.
 *
 * @param nowMs - Current time in milliseconds.
 * @param days - Number of days to look back.
 */
export function getUpdatedWithinFacet(nowMs: number, days: number): string {
  return `modified_timestamp >= ${getHourlyUnixBucket(nowMs, days * 24 * 3600)}`;
}
