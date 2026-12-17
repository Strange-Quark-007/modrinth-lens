import { getHourlyUnixBucket } from '@/hooks/modrinth/client';
import { formatFullNumber } from '@/lib/format';
import type { LatestReleaseInfo } from '@/lib/version-support';

import {
  DISCOVERY_PRESETS,
  type DiscoveryPresetDefinition,
  type DiscoveryPresetId,
  getDiscoveryPresetConfig,
} from './discovery-presets.config';

const DAY_SECONDS = 24 * 3600;

export const DISCOVERY_PRESET_IDS = new Set<DiscoveryPresetId>(DISCOVERY_PRESETS.map((preset) => preset.id));

const LIBRARY_EXCLUSION_FACET = 'categories!=library';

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
function getNegationsForConfig(config: DiscoveryPresetDefinition): DiscoveryPresetNegation[] {
  if (!config.excludeLibraries) {
    return [];
  }
  return [{ facet: LIBRARY_EXCLUSION_FACET, labelKey: 'explorer.negation.library' }];
}

export function getDiscoveryPresetNegations(preset: DiscoveryPresetId | null): DiscoveryPresetNegation[] {
  const config = getDiscoveryPresetConfig(preset);
  return config ? getNegationsForConfig(config) : [];
}

export function getDiscoveryPresetAppliedFilters(
  preset: DiscoveryPresetId | null,
  latestRelease: LatestReleaseInfo | null | undefined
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
  exclusion = ''
): DiscoveryPresetDescription {
  const missingVersionData = preset.versionRule === 'latest-series' && !latestRelease;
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

  return { descriptionKey, params };
}

interface DiscoveryFacetContext {
  nowMs: number | undefined;
  omittedFacets?: readonly string[];
  latestRelease?: LatestReleaseInfo | null;
}

export function getDiscoveryPresetFacets(preset: DiscoveryPresetId | null, context: DiscoveryFacetContext): string[][] {
  const config = getDiscoveryPresetConfig(preset);
  if (!config) {
    return [];
  }
  return getDiscoveryPresetFacetsForConfig(config, context);
}

export function getDiscoveryPresetFacetsForConfig(
  config: DiscoveryPresetDefinition,
  { nowMs, omittedFacets = [], latestRelease }: DiscoveryFacetContext
): string[][] {
  if (nowMs === undefined) {
    return [];
  }
  if (config.versionRule === 'latest-series' && !latestRelease) {
    return [];
  }

  const ago = (days: number) => getHourlyUnixBucket(nowMs, days * DAY_SECONDS);
  const exclusions = getNegationsForConfig(config)
    .map((negation) => negation.facet)
    .filter((facet) => !omittedFacets.includes(facet));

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
