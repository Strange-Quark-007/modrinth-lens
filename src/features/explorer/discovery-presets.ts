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

/** Set of valid discovery preset IDs for URL parsing. */
export const DISCOVERY_PRESET_IDS = new Set<DiscoveryPresetId>(DISCOVERY_PRESETS.map((preset) => preset.id));

const LIBRARY_EXCLUSION_FACET = 'categories!=library';

/** Facet explicitly excluded by a discovery preset. */
export interface DiscoveryPresetNegation {
  facet: string;
  labelKey: string;
}

/** Visual group for a preset-applied filter tag. */
export type DiscoveryFilterGroup = 'time' | 'metrics' | 'compatibility' | 'content';

/** Rendered description tag for a preset-applied filter. */
export interface DiscoveryFilterTag {
  /** Stable rule identifier, also used for omission. */
  rule: string;
  group: DiscoveryFilterGroup;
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

/**
 * List exclusion facets active for a discovery preset.
 *
 * @param preset - Discovery preset ID or null.
 */
export function getDiscoveryPresetNegations(preset: DiscoveryPresetId | null): DiscoveryPresetNegation[] {
  const config = getDiscoveryPresetConfig(preset);
  return config ? getNegationsForConfig(config) : [];
}

/**
 * List human-readable filter tags applied by a discovery preset.
 *
 * @param preset - Discovery preset ID or null.
 * @param latestRelease - Latest stable release used for version-dependent presets.
 */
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
        rule: 'version',
        group: 'compatibility',
        labelKey: 'explorer.filter.supportsVersion',
        labelParams: { version: latestRelease.series },
      }
    : { rule: 'version', group: 'compatibility', labelKey: 'explorer.filter.supportsLatestVersion' };
  const tags: DiscoveryFilterTag[] = [];

  if (config.downloads) {
    const { min, max } = config.downloads;
    tags.push({
      rule: 'downloads',
      group: 'metrics',
      labelKey:
        min !== undefined && max !== undefined
          ? 'explorer.presetTag.downloadsRange'
          : min !== undefined
            ? 'explorer.presetTag.downloadsMin'
            : 'explorer.presetTag.downloadsMax',
      labelParams: {
        min: min !== undefined ? formatFullNumber(min) : '',
        max: max !== undefined ? formatFullNumber(max) : '',
      },
    });
  }
  if (config.follows) {
    const { min, max } = config.follows;
    tags.push({
      rule: 'follows',
      group: 'metrics',
      labelKey:
        min !== undefined && max !== undefined
          ? 'explorer.presetTag.followsRange'
          : min !== undefined
            ? 'explorer.presetTag.followsMin'
            : 'explorer.presetTag.followsMax',
      labelParams: {
        min: min !== undefined ? formatFullNumber(min) : '',
        max: max !== undefined ? formatFullNumber(max) : '',
      },
    });
  }
  if (config.createdWithinDays !== undefined) {
    tags.push({
      rule: 'created-within',
      group: 'time',
      labelKey: 'explorer.timeFilter.createdWithin',
      labelParams: { days: config.createdWithinDays },
    });
  }
  if (config.createdOlderThanDays !== undefined) {
    tags.push({
      rule: 'created-older-than',
      group: 'time',
      labelKey: 'explorer.timeFilter.createdOlderThan',
      labelParams: { days: config.createdOlderThanDays },
    });
  }
  if (config.versionRule === 'latest-series') {
    tags.push(latestVersionTag);
  }
  if (config.loaderRule === 'all-fabric-forge-neoforge') {
    tags.push({ rule: 'loaders', group: 'compatibility', labelKey: 'explorer.filter.supportsAllLoaders' });
  }
  if (config.categoryRule === 'library') {
    tags.push({ rule: 'category', group: 'content', labelKey: 'explorer.filter.categoryLibrary' });
  }
  if (config.updatedWithinDays !== undefined) {
    tags.push({
      rule: 'updated-within',
      group: 'time',
      labelKey: 'explorer.timeFilter.updatedWithin',
      labelParams: { days: config.updatedWithinDays },
    });
  }
  if (config.updatedOlderThanDays !== undefined) {
    tags.push({
      rule: 'updated-older-than',
      group: 'time',
      labelKey: 'explorer.timeFilter.updatedOlderThan',
      labelParams: { days: config.updatedOlderThanDays },
    });
  }

  return tags;
}

/** Translation key and params for a discovery preset description. */
export interface DiscoveryPresetDescription {
  descriptionKey: string;
  params: Record<string, string | number>;
}

/**
 * Resolve the description translation key and interpolation params for a preset.
 *
 * @param preset - Preset config.
 * @param latestRelease - Latest stable release, if available.
 * @param exclusion - Preformatted exclusion text.
 */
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

/**
 * Build Modrinth facets for a discovery preset.
 *
 * @param preset - Discovery preset ID or null.
 * @param context - Time bucket, omitted facets, and latest release data.
 */
export function getDiscoveryPresetFacets(preset: DiscoveryPresetId | null, context: DiscoveryFacetContext): string[][] {
  const config = getDiscoveryPresetConfig(preset);
  if (!config) {
    return [];
  }
  return getDiscoveryPresetFacetsForConfig(config, context);
}

/**
 * Build Modrinth facets directly from a preset config.
 *
 * @param config - Preset config.
 * @param context - Time bucket, omitted facets, and latest release data.
 */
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
  const omitted = new Set(omittedFacets);
  const exclusions = getNegationsForConfig(config)
    .map((negation) => negation.facet)
    .filter((facet) => !omitted.has(facet));

  const layers: string[][] = [];

  if (config.versionRule === 'latest-series' && !omitted.has('version')) {
    layers.push(latestRelease!.seriesVersions.map((version) => `versions:${version}`));
  }
  if (config.projectTypeRule === 'mod' && !omitted.has('project-type')) {
    layers.push(['project_type:mod']);
  }
  if (config.loaderRule === 'all-fabric-forge-neoforge' && !omitted.has('loaders')) {
    layers.push(['loaders:fabric'], ['loaders:forge'], ['loaders:neoforge']);
  }
  if (config.categoryRule === 'library' && !omitted.has('category')) {
    layers.push(['categories:library']);
  }
  if (config.createdWithinDays !== undefined && !omitted.has('created-within')) {
    layers.push([`created_timestamp >= ${ago(config.createdWithinDays)}`]);
  }
  if (config.createdOlderThanDays !== undefined && !omitted.has('created-older-than')) {
    layers.push([`created_timestamp < ${ago(config.createdOlderThanDays)}`]);
  }
  if (config.updatedWithinDays !== undefined && !omitted.has('updated-within')) {
    layers.push([`modified_timestamp >= ${ago(config.updatedWithinDays)}`]);
  }
  if (config.updatedOlderThanDays !== undefined && !omitted.has('updated-older-than')) {
    layers.push([`modified_timestamp < ${ago(config.updatedOlderThanDays)}`]);
  }

  return [...layers, ...exclusions.map((facet) => [facet])];
}
