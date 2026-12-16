import { getHourlyUnixBucket } from '@/hooks/modrinth/client';
import type { LatestReleaseInfo, MinecraftRelease } from '@/lib/version-support';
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

export interface DiscoveryPresetNegation {
  facet: string;
  labelKey: string;
}

export interface DiscoveryFilterTag {
  labelKey: string;
  labelParams?: Record<string, string | number>;
}

const DAY_SECONDS = 24 * 3600;

// Floors anchored to catalog tiers: 59% of projects sit below 1K downloads and
// 86% below 10K, so most filters start at 100, 1K, or 10K rather than 100K.
export const DISCOVERY_DOWNLOAD_THRESHOLDS = {
  earlyMin: 500,
  nicheMax: 1_000,
  gemMin: 1_000,
  gemMax: 50_000,
  underfollowedMin: 100,
  underfollowedMax: 50_000,
  popularMin: 10_000,
  oldActiveMin: 1_000,
  stalwartMin: 1_000,
  portMin: 1_000,
  portMax: 500_000,
  infrastructureMin: 10_000,
} as const;

export const DISCOVERY_FOLLOWER_THRESHOLDS = {
  earlyMin: 5,
  underfollowedMax: 25,
  nicheMin: 25,
  nicheMax: 500,
  lovedMin: 75,
  gemMax: 750,
} as const;

export const DISCOVERY_THRESHOLDS = {
  // Days since created
  earlyTractionMaxAgeDays: 90,
  underfollowedMinAgeDays: 90,
  nicheFavoriteMinAgeDays: 365,
  hiddenGemsMinAgeDays: 365,
  oldButActiveMinAgeDays: 365,
  // Days since last update
  underfollowedActiveDays: 30,
  activeUpdatedDays: 30, // old-but-active
  popularInactiveStaleDays: 365,
  portActiveDays: 365,
  crossLoaderActiveDays: 90,
} as const;

// Last 8 stable releases: currently 1.21.10, 1.21.11, and all 26.1-26.4 releases.
export const PORT_CANDIDATE_RECENT_RELEASES = 8;

export function getRecentVersionsLabel(recentReleases: readonly MinecraftRelease[]): string {
  return recentReleases
    .map((release) => release.version)
    .reverse()
    .join(', ');
}

export const DISCOVERY_PRESETS: readonly DiscoveryPresetDefinition[] = [
  {
    id: 'early-traction',
    labelKey: 'explorer.preset.earlyTraction',
    descriptionKey: 'explorer.presetDesc.earlyTraction',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: { min: DISCOVERY_DOWNLOAD_THRESHOLDS.earlyMin },
      follows: { min: DISCOVERY_FOLLOWER_THRESHOLDS.earlyMin },
    },
  },
  {
    id: 'underfollowed',
    labelKey: 'explorer.preset.underfollowed',
    descriptionKey: 'explorer.presetDesc.underfollowed',
    defaultIndex: 'updated',
    numericFilters: {
      downloads: {
        min: DISCOVERY_DOWNLOAD_THRESHOLDS.underfollowedMin,
        max: DISCOVERY_DOWNLOAD_THRESHOLDS.underfollowedMax,
      },
      follows: { max: DISCOVERY_FOLLOWER_THRESHOLDS.underfollowedMax },
    },
  },
  {
    id: 'niche-favorite',
    labelKey: 'explorer.preset.nicheFavorite',
    descriptionKey: 'explorer.presetDesc.nicheFavorite',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: { max: DISCOVERY_DOWNLOAD_THRESHOLDS.nicheMax },
      follows: {
        min: DISCOVERY_FOLLOWER_THRESHOLDS.nicheMin,
        max: DISCOVERY_FOLLOWER_THRESHOLDS.nicheMax,
      },
    },
  },
  {
    id: 'hidden-gems',
    labelKey: 'explorer.preset.hiddenGems',
    descriptionKey: 'explorer.presetDesc.hiddenGems',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: {
        min: DISCOVERY_DOWNLOAD_THRESHOLDS.gemMin,
        max: DISCOVERY_DOWNLOAD_THRESHOLDS.gemMax,
      },
      follows: {
        min: DISCOVERY_FOLLOWER_THRESHOLDS.lovedMin,
        max: DISCOVERY_FOLLOWER_THRESHOLDS.gemMax,
      },
    },
  },
  {
    id: 'popular-inactive',
    labelKey: 'explorer.preset.popularInactive',
    descriptionKey: 'explorer.presetDesc.popularInactive',
    defaultIndex: 'downloads',
    numericFilters: { downloads: { min: DISCOVERY_DOWNLOAD_THRESHOLDS.popularMin } },
  },
  {
    id: 'old-but-active',
    labelKey: 'explorer.preset.oldButActive',
    descriptionKey: 'explorer.presetDesc.oldButActive',
    defaultIndex: 'updated',
    numericFilters: { downloads: { min: DISCOVERY_DOWNLOAD_THRESHOLDS.oldActiveMin } },
  },
  {
    id: 'cross-loader-stalwarts',
    labelKey: 'explorer.preset.crossLoaderStalwarts',
    descriptionKey: 'explorer.presetDesc.crossLoaderStalwarts',
    defaultIndex: 'follows',
    numericFilters: { downloads: { min: DISCOVERY_DOWNLOAD_THRESHOLDS.stalwartMin } },
  },
  {
    id: 'port-candidates',
    labelKey: 'explorer.preset.portCandidates',
    descriptionKey: 'explorer.presetDesc.portCandidates',
    defaultIndex: 'follows',
    numericFilters: {
      downloads: {
        min: DISCOVERY_DOWNLOAD_THRESHOLDS.portMin,
        max: DISCOVERY_DOWNLOAD_THRESHOLDS.portMax,
      },
    },
  },
  {
    id: 'silent-infrastructure',
    labelKey: 'explorer.preset.silentInfrastructure',
    descriptionKey: 'explorer.presetDesc.silentInfrastructure',
    defaultIndex: 'downloads',
    numericFilters: { downloads: { min: DISCOVERY_DOWNLOAD_THRESHOLDS.infrastructureMin } },
  },
] as const;

export const DISCOVERY_PRESET_IDS = new Set<DiscoveryPresetId>(DISCOVERY_PRESETS.map((preset) => preset.id));

const LIBRARY_EXCLUSION_FACET = 'categories!=library';

// Modrinth facets are AND across groups and OR within each group. "Exactly one
// loader" needs one "at least one loader" clause plus a "not both" clause for
// every pair of loaders.
const SINGLE_LOADER_FACETS = [
  ['loaders:fabric', 'loaders:forge', 'loaders:neoforge', 'loaders:quilt'],
  ['loaders!=fabric', 'loaders!=forge'],
  ['loaders!=fabric', 'loaders!=neoforge'],
  ['loaders!=fabric', 'loaders!=quilt'],
  ['loaders!=forge', 'loaders!=neoforge'],
  ['loaders!=forge', 'loaders!=quilt'],
  ['loaders!=neoforge', 'loaders!=quilt'],
];

// The Modrinth search API treats `versions!=X` as "supports at least one version
// other than X" rather than "does not support X", so version exclusions cannot
// be expressed as facets. Loader and category exclusions (`loaders!=X`,
// `categories!=X`) do exclude matching projects.
export function getDiscoveryPresetNegations(preset: DiscoveryPresetId | null): DiscoveryPresetNegation[] {
  if (preset === null || preset === 'silent-infrastructure') {
    return [];
  }
  return [{ facet: LIBRARY_EXCLUSION_FACET, labelKey: 'explorer.negation.library' }];
}

export function getDiscoveryPresetAppliedFilters(
  preset: DiscoveryPresetId | null,
  latestRelease: LatestReleaseInfo | null | undefined,
  recentReleases: readonly MinecraftRelease[] = []
): DiscoveryFilterTag[] {
  if (preset === null) {
    return [];
  }
  const T = DISCOVERY_THRESHOLDS;
  const latestVersionTag: DiscoveryFilterTag = latestRelease
    ? {
        labelKey: 'explorer.filter.supportsVersion',
        labelParams: { version: latestRelease.series },
      }
    : { labelKey: 'explorer.filter.supportsLatestVersion' };
  const recentVersions = getRecentVersionsLabel(recentReleases);

  switch (preset) {
    case 'early-traction':
      return [
        { labelKey: 'explorer.timeFilter.createdWithin', labelParams: { days: T.earlyTractionMaxAgeDays } },
        latestVersionTag,
      ];
    case 'underfollowed':
      return [
        { labelKey: 'explorer.timeFilter.createdOlderThan', labelParams: { days: T.underfollowedMinAgeDays } },
        { labelKey: 'explorer.timeFilter.updatedWithin', labelParams: { days: T.underfollowedActiveDays } },
      ];
    case 'niche-favorite':
      return [{ labelKey: 'explorer.timeFilter.createdOlderThan', labelParams: { days: T.nicheFavoriteMinAgeDays } }];
    case 'hidden-gems':
      return [{ labelKey: 'explorer.timeFilter.createdOlderThan', labelParams: { days: T.hiddenGemsMinAgeDays } }];
    case 'popular-inactive':
      return [{ labelKey: 'explorer.timeFilter.updatedOlderThan', labelParams: { days: T.popularInactiveStaleDays } }];
    case 'old-but-active':
      return [
        { labelKey: 'explorer.timeFilter.createdOlderThan', labelParams: { days: T.oldButActiveMinAgeDays } },
        { labelKey: 'explorer.timeFilter.updatedWithin', labelParams: { days: T.activeUpdatedDays } },
      ];
    case 'cross-loader-stalwarts':
      return [
        { labelKey: 'explorer.filter.supportsAllLoaders' },
        { labelKey: 'explorer.timeFilter.updatedWithin', labelParams: { days: T.crossLoaderActiveDays } },
      ];
    case 'port-candidates':
      return [
        { labelKey: 'explorer.filter.singleLoader' },
        ...(recentVersions
          ? [{ labelKey: 'explorer.filter.supportsRecentVersions', labelParams: { versions: recentVersions } }]
          : []),
        { labelKey: 'explorer.timeFilter.updatedWithin', labelParams: { days: T.portActiveDays } },
      ];
    case 'silent-infrastructure':
      return [{ labelKey: 'explorer.filter.categoryLibrary' }];
  }
}

interface DiscoveryFacetContext {
  nowMs: number | undefined;
  omittedFacets?: readonly string[];
  latestRelease?: LatestReleaseInfo | null;
  recentReleases?: readonly MinecraftRelease[];
}

export function getDiscoveryPresetFacets(
  preset: DiscoveryPresetId | null,
  { nowMs, omittedFacets = [], latestRelease, recentReleases = [] }: DiscoveryFacetContext
): string[][] {
  if (preset === null || nowMs === undefined) {
    return [];
  }
  if (preset === 'early-traction' && !latestRelease) {
    return [];
  }
  if (preset === 'port-candidates' && recentReleases.length === 0) {
    return [];
  }
  const T = DISCOVERY_THRESHOLDS;
  const ago = (days: number) => getHourlyUnixBucket(nowMs, days * DAY_SECONDS);
  const exclusions = getDiscoveryPresetNegations(preset)
    .map((negation) => negation.facet)
    .filter((facet) => !omittedFacets.includes(facet));
  const recentVersionFacets = recentReleases.map((release) => `versions:${release.version}`);

  let layers: string[][];
  switch (preset) {
    case 'early-traction':
      layers = [
        latestRelease!.seriesVersions.map((version) => `versions:${version}`),
        [`created_timestamp >= ${ago(T.earlyTractionMaxAgeDays)}`],
      ];
      break;
    case 'underfollowed':
      layers = [
        [`created_timestamp < ${ago(T.underfollowedMinAgeDays)}`],
        [`modified_timestamp >= ${ago(T.underfollowedActiveDays)}`],
      ];
      break;
    case 'niche-favorite':
      layers = [[`created_timestamp < ${ago(T.nicheFavoriteMinAgeDays)}`]];
      break;
    case 'hidden-gems':
      layers = [[`created_timestamp < ${ago(T.hiddenGemsMinAgeDays)}`]];
      break;
    case 'popular-inactive':
      layers = [[`modified_timestamp < ${ago(T.popularInactiveStaleDays)}`]];
      break;
    case 'old-but-active':
      layers = [
        [`created_timestamp < ${ago(T.oldButActiveMinAgeDays)}`],
        [`modified_timestamp >= ${ago(T.activeUpdatedDays)}`],
      ];
      break;
    case 'cross-loader-stalwarts':
      layers = [
        ['project_type:mod'],
        ['loaders:fabric'],
        ['loaders:forge'],
        ['loaders:neoforge'],
        [`modified_timestamp >= ${ago(T.crossLoaderActiveDays)}`],
      ];
      break;
    case 'port-candidates':
      layers = [
        ['project_type:mod'],
        ...SINGLE_LOADER_FACETS,
        recentVersionFacets,
        [`modified_timestamp >= ${ago(T.portActiveDays)}`],
      ];
      break;
    case 'silent-infrastructure':
      layers = [['categories:library']];
      break;
    default:
      layers = [];
  }

  return [...layers, ...exclusions.map((facet) => [facet])];
}
