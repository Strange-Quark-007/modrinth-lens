import type { SearchSortIndex } from '@/types/types';

export type DiscoveryPresetId =
  | 'early-traction'
  | 'underfollowed'
  | 'niche-favorite'
  | 'hidden-gems'
  | 'popular-inactive'
  | 'old-but-active'
  | 'cross-loader-stalwarts'
  | 'port-candidates'
  | 'silent-infrastructure';

export interface PresetNumericRange {
  min?: number;
  max?: number;
}

export type DiscoveryPresetVersionRule = 'latest-series' | 'recent-releases';
export type DiscoveryPresetLoaderRule = 'all-fabric-forge-neoforge' | 'exactly-one-mod-loader';
export type DiscoveryPresetUpdatedChips = 'all' | 'none' | 'from-created-window' | 'from-updated-window';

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

export const DISCOVERY_PRESETS: readonly DiscoveryPresetDefinition[] = [
  {
    id: 'early-traction',
    labelKey: 'explorer.preset.earlyTraction',
    descriptionKey: 'explorer.presetDesc.earlyTraction',
    descriptionFallbackKey: 'explorer.presetDesc.earlyTractionLatest',
    defaultIndex: 'follows',
    downloads: { min: 500 },
    follows: { min: 5 },
    createdWithinDays: 90,
    versionRule: 'latest-series',
    excludeLibraries: true,
    contextualUpdatedChips: 'from-created-window',
  },
  {
    id: 'underfollowed',
    labelKey: 'explorer.preset.underfollowed',
    descriptionKey: 'explorer.presetDesc.underfollowed',
    defaultIndex: 'updated',
    downloads: { min: 100, max: 50_000 },
    follows: { max: 25 },
    createdOlderThanDays: 90,
    updatedWithinDays: 30,
    excludeLibraries: true,
    contextualUpdatedChips: 'from-updated-window',
  },
  {
    id: 'niche-favorite',
    labelKey: 'explorer.preset.nicheFavorite',
    descriptionKey: 'explorer.presetDesc.nicheFavorite',
    defaultIndex: 'follows',
    downloads: { max: 1_000 },
    follows: { min: 25, max: 500 },
    createdOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'all',
  },
  {
    id: 'hidden-gems',
    labelKey: 'explorer.preset.hiddenGems',
    descriptionKey: 'explorer.presetDesc.hiddenGems',
    defaultIndex: 'follows',
    downloads: { min: 1_000, max: 50_000 },
    follows: { min: 75, max: 750 },
    createdOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'all',
  },
  {
    id: 'popular-inactive',
    labelKey: 'explorer.preset.popularInactive',
    descriptionKey: 'explorer.presetDesc.popularInactive',
    defaultIndex: 'downloads',
    downloads: { min: 10_000 },
    updatedOlderThanDays: 365,
    excludeLibraries: true,
    contextualUpdatedChips: 'none',
  },
  {
    id: 'old-but-active',
    labelKey: 'explorer.preset.oldButActive',
    descriptionKey: 'explorer.presetDesc.oldButActive',
    defaultIndex: 'updated',
    downloads: { min: 1_000 },
    createdOlderThanDays: 365,
    updatedWithinDays: 30,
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
    id: 'port-candidates',
    labelKey: 'explorer.preset.portCandidates',
    descriptionKey: 'explorer.presetDesc.portCandidates',
    descriptionFallbackKey: 'explorer.presetDesc.portCandidatesLatest',
    defaultIndex: 'follows',
    downloads: { min: 1_000, max: 500_000 },
    updatedWithinDays: 365,
    versionRule: 'recent-releases',
    loaderRule: 'exactly-one-mod-loader',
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

export function getDiscoveryPresetConfig(
  preset: DiscoveryPresetId | null | undefined
): DiscoveryPresetDefinition | undefined {
  if (!preset) {
    return undefined;
  }
  return DISCOVERY_PRESETS.find((item) => item.id === preset);
}
