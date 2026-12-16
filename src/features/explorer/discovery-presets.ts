import { getHourlyUnixBucket } from '@/hooks/modrinth/client';
import type { SearchSortIndex } from '@/types/types';

export type DiscoveryPresetId =
  | 'recently-published'
  | 'early-traction'
  | 'low-traction'
  | 'quiet-maintainer'
  | 'underfollowed'
  | 'niche-favorite'
  | 'hidden-gems'
  | 'popular-inactive'
  | 'old-but-active';

export interface PresetNumericRange {
  min?: number;
  max?: number;
}

export interface PresetNumericFilters {
  downloads?: PresetNumericRange;
  follows?: PresetNumericRange;
}

export interface DiscoveryPresetDefinition {
  id: DiscoveryPresetId;
  labelKey: string;
  descriptionKey: string;
  defaultIndex: SearchSortIndex;
  numericFilters?: PresetNumericFilters;
}

const DAY_SECONDS = 24 * 3600;

const DL_LOW = 1_000;
const DL_MID = 5_000;
const DL_HIGH = 10_000;
const DL_TOP = 100_000;
const FOLLOWS_FEW = 50;
const FOLLOWS_LOVED = 100;
const FOLLOWS_MAX = 1000;

export const DISCOVERY_THRESHOLDS = {
  // Days since created
  recentlyPublishedDays: 30, // recently-published: younger than this; early-traction: older
  earlyTractionMaxAgeDays: 365,
  lowTractionMinAgeDays: 90,
  underfollowedMinAgeDays: 90,
  quietMaintainerMinAgeDays: 180,
  nicheFavoriteMinAgeDays: 365,
  hiddenGemsMinAgeDays: 365,
  oldButActiveMinAgeDays: 730,
  // Days since last update
  activeUpdatedDays: 30, // quiet-maintainer, old-but-active
  popularInactiveStaleDays: 730,
} as const;

export const DISCOVERY_PRESETS: readonly DiscoveryPresetDefinition[] = [
  {
    id: 'recently-published',
    labelKey: 'explorer.preset.recentlyPublished',
    descriptionKey: 'explorer.presetDesc.recentlyPublished',
    defaultIndex: 'newest',
  },
  {
    id: 'early-traction',
    labelKey: 'explorer.preset.earlyTraction',
    descriptionKey: 'explorer.presetDesc.earlyTraction',
    defaultIndex: 'downloads',
    numericFilters: {
      downloads: { min: DL_LOW },
      follows: { min: FOLLOWS_FEW },
    },
  },
  {
    id: 'low-traction',
    labelKey: 'explorer.preset.lowTraction',
    descriptionKey: 'explorer.presetDesc.lowTraction',
    defaultIndex: 'downloads',
    numericFilters: {
      downloads: { max: DL_LOW },
      follows: { max: FOLLOWS_FEW },
    },
  },
  {
    id: 'quiet-maintainer',
    labelKey: 'explorer.preset.quietMaintainer',
    descriptionKey: 'explorer.presetDesc.quietMaintainer',
    defaultIndex: 'downloads',
    numericFilters: {
      downloads: { min: DL_LOW, max: DL_MID },
      follows: { max: FOLLOWS_FEW },
    },
  },
  {
    id: 'underfollowed',
    labelKey: 'explorer.preset.underfollowed',
    descriptionKey: 'explorer.presetDesc.underfollowed',
    defaultIndex: 'downloads',
    numericFilters: {
      downloads: { min: DL_HIGH, max: DL_TOP },
      follows: { max: FOLLOWS_FEW },
    },
  },
  {
    id: 'niche-favorite',
    labelKey: 'explorer.preset.nicheFavorite',
    descriptionKey: 'explorer.presetDesc.nicheFavorite',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: { max: DL_MID },
      follows: { min: FOLLOWS_LOVED, max: FOLLOWS_MAX },
    },
  },
  {
    id: 'hidden-gems',
    labelKey: 'explorer.preset.hiddenGems',
    descriptionKey: 'explorer.presetDesc.hiddenGems',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: { min: DL_MID, max: DL_TOP },
      follows: { min: FOLLOWS_LOVED, max: FOLLOWS_MAX },
    },
  },
  {
    id: 'popular-inactive',
    labelKey: 'explorer.preset.popularInactive',
    descriptionKey: 'explorer.presetDesc.popularInactive',
    defaultIndex: 'downloads',
    numericFilters: { downloads: { min: DL_TOP } },
  },
  {
    id: 'old-but-active',
    labelKey: 'explorer.preset.oldButActive',
    descriptionKey: 'explorer.presetDesc.oldButActive',
    defaultIndex: 'downloads',
    numericFilters: { downloads: { min: DL_TOP } },
  },
] as const;

export const DISCOVERY_PRESET_IDS = new Set<DiscoveryPresetId>(DISCOVERY_PRESETS.map((preset) => preset.id));

interface DiscoveryFacetContext {
  nowMs: number | undefined;
}

export function getDiscoveryPresetFacets(
  preset: DiscoveryPresetId | null,
  { nowMs }: DiscoveryFacetContext
): string[][] {
  if (preset === null || nowMs === undefined) {
    return [];
  }
  const T = DISCOVERY_THRESHOLDS;
  const ago = (days: number) => getHourlyUnixBucket(nowMs, days * DAY_SECONDS);

  switch (preset) {
    case 'recently-published':
      return [[`created_timestamp >= ${ago(T.recentlyPublishedDays)}`]];
    case 'early-traction':
      return [
        [`created_timestamp >= ${ago(T.earlyTractionMaxAgeDays)}`],
        [`created_timestamp < ${ago(T.recentlyPublishedDays)}`],
      ];
    case 'low-traction':
      return [[`created_timestamp < ${ago(T.lowTractionMinAgeDays)}`]];
    case 'quiet-maintainer':
      return [
        [`created_timestamp < ${ago(T.quietMaintainerMinAgeDays)}`],
        [`modified_timestamp >= ${ago(T.activeUpdatedDays)}`],
      ];
    case 'underfollowed':
      return [[`created_timestamp < ${ago(T.underfollowedMinAgeDays)}`]];
    case 'niche-favorite':
      return [[`created_timestamp < ${ago(T.nicheFavoriteMinAgeDays)}`]];
    case 'hidden-gems':
      return [[`created_timestamp < ${ago(T.hiddenGemsMinAgeDays)}`]];
    case 'popular-inactive':
      return [[`modified_timestamp < ${ago(T.popularInactiveStaleDays)}`]];
    case 'old-but-active':
      return [
        [`created_timestamp < ${ago(T.oldButActiveMinAgeDays)}`],
        [`modified_timestamp >= ${ago(T.activeUpdatedDays)}`],
      ];
    default:
      return [];
  }
}
