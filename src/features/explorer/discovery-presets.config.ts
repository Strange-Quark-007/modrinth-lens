import type { SearchSortIndex } from '@/types/types';

/** Valid discovery preset identifiers. */
export type DiscoveryPresetId =
  | 'early-traction'
  | 'underfollowed'
  | 'niche-favorite'
  | 'hidden-gems'
  | 'popular-inactive'
  | 'old-but-active'
  | 'cross-loader-stalwarts'
  | 'silent-infrastructure';

/** Optional inclusive numeric bounds for a discovery preset. */
export interface PresetNumericRange {
  min?: number;
  max?: number;
}

/** Version rule used by a discovery preset. */
export type DiscoveryPresetVersionRule = 'latest-series';

/** Loader rule used by a discovery preset. */
export type DiscoveryPresetLoaderRule = 'all-fabric-forge-neoforge';

/** Updated-within chip visibility rule used by a discovery preset. */
export type DiscoveryPresetUpdatedChips = 'all' | 'none' | 'from-created-window' | 'from-updated-window';

/** Declarative definition of one explorer discovery preset. */
export interface DiscoveryPresetDefinition {
  id: DiscoveryPresetId;
  labelKey: string;
  descriptionKey: string;
  descriptionFallbackKey?: string;
  defaultIndex: SearchSortIndex;
  downloads?: PresetNumericRange;
  follows?: PresetNumericRange;
  createdWithinDays?: number;
  createdOlderThanDays?: number;
  updatedWithinDays?: number;
  updatedOlderThanDays?: number;
  versionRule?: DiscoveryPresetVersionRule;
  loaderRule?: DiscoveryPresetLoaderRule;
  projectTypeRule?: 'mod';
  categoryRule?: 'library';
  excludeLibraries: boolean;
  contextualUpdatedChips: DiscoveryPresetUpdatedChips;
}

// Calibrated 2026-12-17 against live Modrinth search counts (servers excluded).
// Catalog percentiles: 13% below 100 downloads, 59% below 1K, 86% below 10K,
// 95% below 100K, 98% below 1M. So 1K is roughly median, 10K is top 14%, and
// 100K is top 5%.
// Measured total_hits: early-traction 1152, underfollowed 4524, niche-favorite 4381,
// hidden-gems 4000, popular-inactive 2301, old-but-active 3412,
// cross-loader-stalwarts 4560, silent-infrastructure 1269.
/** Ordered explorer discovery presets. */
export const DISCOVERY_PRESETS: readonly DiscoveryPresetDefinition[] = [
  {
    id: 'early-traction',
    labelKey: 'explorer.preset.earlyTraction',
    descriptionKey: 'explorer.presetDesc.earlyTraction',
    descriptionFallbackKey: 'explorer.presetDesc.earlyTractionLatest',
    defaultIndex: 'follows',
    downloads: { min: 500 },
    createdWithinDays: 180,
    versionRule: 'latest-series',
    excludeLibraries: true,
    contextualUpdatedChips: 'from-created-window',
  },
  {
    id: 'underfollowed',
    labelKey: 'explorer.preset.underfollowed',
    descriptionKey: 'explorer.presetDesc.underfollowed',
    defaultIndex: 'updated',
    downloads: { min: 10_000 },
    follows: { max: 50 },
    createdOlderThanDays: 90,
    updatedWithinDays: 120,
    excludeLibraries: true,
    contextualUpdatedChips: 'from-updated-window',
  },
  {
    id: 'niche-favorite',
    labelKey: 'explorer.preset.nicheFavorite',
    descriptionKey: 'explorer.presetDesc.nicheFavorite',
    defaultIndex: 'follows',
    downloads: { max: 2_500 },
    follows: { min: 10 },
    createdOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'all',
  },
  {
    id: 'hidden-gems',
    labelKey: 'explorer.preset.hiddenGems',
    descriptionKey: 'explorer.presetDesc.hiddenGems',
    defaultIndex: 'follows',
    downloads: { min: 1_000, max: 10_000 },
    follows: { min: 20 },
    createdOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'all',
  },
  {
    id: 'popular-inactive',
    labelKey: 'explorer.preset.popularInactive',
    descriptionKey: 'explorer.presetDesc.popularInactive',
    defaultIndex: 'downloads',
    downloads: { min: 100_000 },
    updatedOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'none',
  },
  {
    id: 'old-but-active',
    labelKey: 'explorer.preset.oldButActive',
    descriptionKey: 'explorer.presetDesc.oldButActive',
    defaultIndex: 'updated',
    downloads: { min: 500 },
    createdOlderThanDays: 1_095,
    updatedWithinDays: 120,
    excludeLibraries: true,
    contextualUpdatedChips: 'from-updated-window',
  },
  {
    id: 'cross-loader-stalwarts',
    labelKey: 'explorer.preset.crossLoaderStalwarts',
    descriptionKey: 'explorer.presetDesc.crossLoaderStalwarts',
    defaultIndex: 'follows',
    downloads: { min: 1_000 },
    updatedWithinDays: 90,
    loaderRule: 'all-fabric-forge-neoforge',
    projectTypeRule: 'mod',
    excludeLibraries: true,
    contextualUpdatedChips: 'from-updated-window',
  },
  {
    id: 'silent-infrastructure',
    labelKey: 'explorer.preset.silentInfrastructure',
    descriptionKey: 'explorer.presetDesc.silentInfrastructure',
    defaultIndex: 'downloads',
    downloads: { min: 10_000 },
    categoryRule: 'library',
    excludeLibraries: false,
    contextualUpdatedChips: 'all',
  },
];

/**
 * Look up a discovery preset definition by ID.
 *
 * @param preset - Discovery preset ID or nullish value.
 */
export function getDiscoveryPresetConfig(
  preset: DiscoveryPresetId | null | undefined
): DiscoveryPresetDefinition | undefined {
  if (!preset) {
    return undefined;
  }
  return DISCOVERY_PRESETS.find((item) => item.id === preset);
}
