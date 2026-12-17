import { getHourlyUnixBucket } from '@/hooks/modrinth/client';
import { formatFullNumber } from '@/lib/format';
import type { LatestReleaseInfo, MinecraftRelease } from '@/lib/version-support';

import {
  DISCOVERY_PRESETS,
  type DiscoveryPresetDefinition,
  type DiscoveryPresetId,
  getDiscoveryPresetConfig,
} from './discovery-presets.config';

const DAY_SECONDS = 24 * 3600;

// Last 8 stable releases: currently 1.21.10, 1.21.11, and all 26.1-26.4 releases.
export const PORT_CANDIDATE_RECENT_RELEASES = 8;

export function getRecentVersionsLabel(recentReleases: readonly MinecraftRelease[]): string {
  return recentReleases
    .map((release) => release.version)
    .reverse()
    .join(', ');
}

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

export interface DiscoveryPresetNegation {
  facet: string;
  labelKey: string;
}

export interface DiscoveryFilterTag {
  labelKey: string;
  labelParams?: Record<string, string | number>;
}

// The Modrinth search API treats `versions!=X` as "supports at least one version
// other than X" rather than "does not support X", so version exclusions cannot
// be expressed as facets. Loader and category exclusions (`loaders!=X`,
// `categories!=X`) do exclude matching projects.
export function getDiscoveryPresetNegations(preset: DiscoveryPresetId | null): DiscoveryPresetNegation[] {
  const config = getDiscoveryPresetConfig(preset);
  if (!config?.excludeLibraries) {
    return [];
  }
  return [{ facet: LIBRARY_EXCLUSION_FACET, labelKey: 'explorer.negation.library' }];
}

export function getDiscoveryPresetAppliedFilters(
  preset: DiscoveryPresetId | null,
  latestRelease: LatestReleaseInfo | null | undefined,
  recentReleases: readonly MinecraftRelease[] = []
): DiscoveryFilterTag[] {
  const config = getDiscoveryPresetConfig(preset);
  if (!config) {
    return [];
  }

  const latestVersionTag: DiscoveryFilterTag = latestRelease
    ? {
        labelKey: 'explorer.filter.supportsVersion',
        labelParams: { version: latestRelease.series },
      }
    : { labelKey: 'explorer.filter.supportsLatestVersion' };
  const recentVersions = getRecentVersionsLabel(recentReleases);
  const tags: DiscoveryFilterTag[] = [];

  if (config.createdWithinDays !== undefined) {
    tags.push({
      labelKey: 'explorer.timeFilter.createdWithin',
      labelParams: { days: config.createdWithinDays },
    });
  }
  if (config.createdOlderThanDays !== undefined) {
    tags.push({
      labelKey: 'explorer.timeFilter.createdOlderThan',
      labelParams: { days: config.createdOlderThanDays },
    });
  }
  if (config.versionRule === 'latest-series') {
    tags.push(latestVersionTag);
  }
  if (config.loaderRule === 'all-fabric-forge-neoforge') {
    tags.push({ labelKey: 'explorer.filter.supportsAllLoaders' });
  }
  if (config.loaderRule === 'exactly-one-mod-loader') {
    tags.push({ labelKey: 'explorer.filter.singleLoader' });
  }
  if (config.versionRule === 'recent-releases' && recentVersions) {
    tags.push({
      labelKey: 'explorer.filter.supportsRecentVersions',
      labelParams: { versions: recentVersions },
    });
  }
  if (config.categoryRule === 'library') {
    tags.push({ labelKey: 'explorer.filter.categoryLibrary' });
  }
  if (config.updatedWithinDays !== undefined) {
    tags.push({
      labelKey: 'explorer.timeFilter.updatedWithin',
      labelParams: { days: config.updatedWithinDays },
    });
  }
  if (config.updatedOlderThanDays !== undefined) {
    tags.push({
      labelKey: 'explorer.timeFilter.updatedOlderThan',
      labelParams: { days: config.updatedOlderThanDays },
    });
  }

  return tags;
}

export interface DiscoveryPresetDescription {
  descriptionKey: string;
  params: Record<string, string | number>;
}

export function getDiscoveryPresetDescription(
  preset: DiscoveryPresetDefinition,
  latestRelease: LatestReleaseInfo | null | undefined,
  recentReleases: readonly MinecraftRelease[] = [],
  exclusion = ''
): DiscoveryPresetDescription {
  const recentVersions = getRecentVersionsLabel(recentReleases);
  const missingVersionData =
    (preset.versionRule === 'latest-series' && !latestRelease) ||
    (preset.versionRule === 'recent-releases' && recentReleases.length === 0);
  const descriptionKey =
    missingVersionData && preset.descriptionFallbackKey ? preset.descriptionFallbackKey : preset.descriptionKey;

  const params: Record<string, string | number> = { exclusion };

  if (preset.downloads?.min !== undefined) {
    const formatted = formatFullNumber(preset.downloads.min);
    params.downloads = formatted;
    params.downloadsMin = formatted;
    params.minDownloads = formatted;
  }
  if (preset.downloads?.max !== undefined) {
    const formatted = formatFullNumber(preset.downloads.max);
    params.downloadsMax = formatted;
    params.maxDownloads = formatted;
  }
  if (preset.follows?.min !== undefined) {
    const formatted = formatFullNumber(preset.follows.min);
    params.follows = formatted;
    params.followsMin = formatted;
  }
  if (preset.follows?.max !== undefined) {
    params.followsMax = formatFullNumber(preset.follows.max);
  }
  if (preset.createdWithinDays !== undefined) {
    params.days = preset.createdWithinDays;
  }
  if (preset.createdOlderThanDays !== undefined) {
    params.minAge = preset.createdOlderThanDays;
  }
  if (preset.updatedWithinDays !== undefined) {
    params.activeDays = preset.updatedWithinDays;
    params.days = preset.updatedWithinDays;
  }
  if (preset.updatedOlderThanDays !== undefined) {
    params.days = preset.updatedOlderThanDays;
  }
  if (preset.versionRule === 'latest-series' && latestRelease) {
    params.version = latestRelease.series;
  }
  if (preset.versionRule === 'recent-releases' && recentVersions) {
    params.versions = recentVersions;
  }

  return { descriptionKey, params };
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
  const config = getDiscoveryPresetConfig(preset);
  if (!config || nowMs === undefined) {
    return [];
  }
  if (config.versionRule === 'latest-series' && !latestRelease) {
    return [];
  }
  if (config.versionRule === 'recent-releases' && recentReleases.length === 0) {
    return [];
  }

  const ago = (days: number) => getHourlyUnixBucket(nowMs, days * DAY_SECONDS);
  const exclusions = getDiscoveryPresetNegations(preset)
    .map((negation) => negation.facet)
    .filter((facet) => !omittedFacets.includes(facet));
  const recentVersionFacets = recentReleases.map((release) => `versions:${release.version}`);

  const layers: string[][] = [];

  if (config.versionRule === 'latest-series') {
    layers.push(latestRelease!.seriesVersions.map((version) => `versions:${version}`));
  }
  if (config.projectTypeRule === 'mod') {
    layers.push(['project_type:mod']);
  }
  if (config.loaderRule === 'all-fabric-forge-neoforge') {
    layers.push(['loaders:fabric'], ['loaders:forge'], ['loaders:neoforge']);
  }
  if (config.loaderRule === 'exactly-one-mod-loader') {
    layers.push(...SINGLE_LOADER_FACETS);
  }
  if (config.versionRule === 'recent-releases') {
    layers.push(recentVersionFacets);
  }
  if (config.categoryRule === 'library') {
    layers.push(['categories:library']);
  }
  if (config.createdWithinDays !== undefined) {
    layers.push([`created_timestamp >= ${ago(config.createdWithinDays)}`]);
  }
  if (config.createdOlderThanDays !== undefined) {
    layers.push([`created_timestamp < ${ago(config.createdOlderThanDays)}`]);
  }
  if (config.updatedWithinDays !== undefined) {
    layers.push([`modified_timestamp >= ${ago(config.updatedWithinDays)}`]);
  }
  if (config.updatedOlderThanDays !== undefined) {
    layers.push([`modified_timestamp < ${ago(config.updatedOlderThanDays)}`]);
  }

  return [...layers, ...exclusions.map((facet) => [facet])];
}
