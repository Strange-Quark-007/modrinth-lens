import { getProjectTypeTags } from '@/lib/project-types';
import type { GameVersionTag, LoaderTag, Project } from '@/types/modrinth';

export interface LatestReleaseInfo {
  version: string;
  series: string;
  date: string;
  seriesVersions: string[];
}

export interface AuthorVersionSupportType {
  type: string;
  supportedCount: number;
  totalCount: number;
}

export interface AuthorVersionSupport {
  supportedCount: number;
  totalCount: number;
  uniformProjectType: string | null;
  typeBreakdown: AuthorVersionSupportType[];
}

export interface MinecraftRelease {
  version: string;
  date: string;
}

const RELEASE_VERSION_RE = /^(\d+\.\d+)(?:\.\d+)*$/;

/**
 * Extract the major.minor series from a stable Minecraft version string
 * (e.g. "26.4" from "26.4.1" or "1.21" from "1.21.4").
 */
export function getVersionSeries(version: string): string | null {
  const match = RELEASE_VERSION_RE.exec(version.trim());
  return match ? match[1] : null;
}

/** Stable numeric release versions only; excludes snapshots, pre-releases, and release candidates. */
export function isStableReleaseVersion(version: string): boolean {
  return getVersionSeries(version) !== null;
}

/**
 * Return true if the given version string is the series itself or a patch in the same series.
 */
export function isVersionInSeries(version: string, series: string): boolean {
  return getVersionSeries(version) === series;
}

/**
 * Keep only stable releases; ignore snapshots, pre-releases, release candidates, alphas, and betas.
 */
export function isStableReleaseTag(tag: GameVersionTag): boolean {
  return tag.version_type === 'release' && getVersionSeries(tag.version) !== null;
}

/**
 * Return all stable release version strings from Modrinth's tag list that belong to `series`.
 */
export function getSeriesVersions(tags: GameVersionTag[], series: string): string[] {
  const versions = new Set<string>();
  for (const tag of tags) {
    if (isStableReleaseTag(tag) && isVersionInSeries(tag.version, series)) {
      versions.add(tag.version);
    }
  }
  return Array.from(versions);
}

/**
 * Pick the newest stable Minecraft release by release date (not array position).
 * Returns null when the list is empty or contains no valid stable releases.
 */
export function getLatestStableRelease(tags: GameVersionTag[] | null | undefined): LatestReleaseInfo | null {
  if (!tags || tags.length === 0) {
    return null;
  }

  let newestTag: GameVersionTag | null = null;
  let newestMs = -Infinity;

  for (const tag of tags) {
    if (!isStableReleaseTag(tag)) {
      continue;
    }
    const dateMs = Date.parse(tag.date);
    if (Number.isNaN(dateMs)) {
      continue;
    }
    if (dateMs > newestMs) {
      newestMs = dateMs;
      newestTag = tag;
    }
  }

  if (!newestTag) {
    return null;
  }

  const series = getVersionSeries(newestTag.version);
  if (!series) {
    return null;
  }

  const seriesVersions = getSeriesVersions(tags, series);
  if (!seriesVersions.includes(newestTag.version)) {
    seriesVersions.push(newestTag.version);
  }

  return {
    version: newestTag.version,
    series,
    date: newestTag.date,
    seriesVersions,
  };
}

interface ValidVersionTag {
  tag: GameVersionTag;
  dateMs: number;
  series: string;
}

interface SeriesAggregate {
  version: string;
  series: string;
  earliestMs: number;
  earliestDate: string;
  seriesVersions: string[];
}

/**
 * Return the most recent `count` stable release series, ordered newest-first.
 * Each entry's `date` is the initial release date of that series (earliest stable tag in it).
 */
export function getRecentReleaseSeries(tags: GameVersionTag[] | null | undefined, count = 4): LatestReleaseInfo[] {
  if (!tags || tags.length === 0 || count <= 0) {
    return [];
  }

  const validTags: ValidVersionTag[] = [];
  for (const tag of tags) {
    if (!isStableReleaseTag(tag)) {
      continue;
    }
    const series = getVersionSeries(tag.version);
    const dateMs = Date.parse(tag.date);
    if (!series || Number.isNaN(dateMs)) {
      continue;
    }
    validTags.push({ tag, dateMs, series });
  }

  validTags.sort((a, b) => b.dateMs - a.dateMs);

  const bySeries = new Map<string, SeriesAggregate>();

  for (const { tag, dateMs, series } of validTags) {
    const existing = bySeries.get(series);
    if (!existing) {
      bySeries.set(series, {
        version: tag.version,
        series,
        earliestMs: dateMs,
        earliestDate: tag.date,
        seriesVersions: [tag.version],
      });
    } else {
      if (!existing.seriesVersions.includes(tag.version)) {
        existing.seriesVersions.push(tag.version);
      }
      if (dateMs < existing.earliestMs) {
        existing.earliestMs = dateMs;
        existing.earliestDate = tag.date;
      }
    }
  }

  return Array.from(bySeries.values())
    .slice(0, count)
    .map(({ version, series, earliestDate, seriesVersions }) => ({
      version,
      series,
      date: earliestDate,
      seriesVersions,
    }));
}

/**
 * Return the most recent major stable releases, newest first.
 *
 * `major` is Modrinth's featured-version flag. Filtering on it keeps the list
 * aligned with real drops across both the 26.x scheme and individual 1.21.x
 * updates, without hardcoding version numbers or dates.
 */
export function getRecentMajorReleases(tags: GameVersionTag[] | null | undefined, count = 6): MinecraftRelease[] {
  if (!tags || tags.length === 0 || count <= 0) {
    return [];
  }

  const releases: Array<MinecraftRelease & { dateMs: number }> = [];
  for (const tag of tags) {
    if (tag.version_type !== 'release' || !tag.major) {
      continue;
    }
    const dateMs = Date.parse(tag.date);
    if (Number.isNaN(dateMs)) {
      continue;
    }
    releases.push({ version: tag.version, date: tag.date, dateMs });
  }

  releases.sort((a, b) => b.dateMs - a.dateMs);

  return releases.slice(0, count).map(({ version, date }) => ({ version, date }));
}

/**
 * Return the most recent stable Minecraft releases, newest first.
 */
export function getRecentStableReleases(tags: GameVersionTag[] | null | undefined, count = 8): MinecraftRelease[] {
  if (!tags || tags.length === 0 || count <= 0) {
    return [];
  }

  const releases: Array<MinecraftRelease & { dateMs: number }> = [];
  for (const tag of tags) {
    if (!isStableReleaseTag(tag)) {
      continue;
    }
    const dateMs = Date.parse(tag.date);
    if (Number.isNaN(dateMs)) {
      continue;
    }
    releases.push({ version: tag.version, date: tag.date, dateMs });
  }

  releases.sort((a, b) => b.dateMs - a.dateMs);

  return releases.slice(0, count).map(({ version, date }) => ({ version, date }));
}

/**
 * A project supports the latest version if it lists the exact latest version
 * or any patch in the same major.minor series.
 */
export function doesProjectSupportSeries(gameVersions: string[] | undefined, series: string): boolean {
  if (!gameVersions || gameVersions.length === 0) {
    return false;
  }
  return gameVersions.some((version) => isVersionInSeries(version, series));
}

/**
 * Count how many of an author's projects with listed game versions support the given series.
 * Projects without any listed game versions are skipped.
 */
export function computeAuthorVersionSupport(
  projects: Project[],
  series: string,
  loaderTags?: LoaderTag[]
): AuthorVersionSupport {
  let supportedCount = 0;
  let totalCount = 0;
  let uniformProjectType: string | null = null;
  let hasMixedTypes = false;
  let seenFirstProject = false;
  const breakdown = new Map<string, AuthorVersionSupportType>();

  for (const project of projects) {
    if (!project.game_versions || project.game_versions.length === 0) {
      continue;
    }
    const isSupported = doesProjectSupportSeries(project.game_versions, series);
    totalCount += 1;
    if (isSupported) {
      supportedCount += 1;
    }

    const tags = getProjectTypeTags(project, loaderTags);
    const primaryType = tags[0] ?? project.project_type;
    const entry = breakdown.get(primaryType) ?? { type: primaryType, supportedCount: 0, totalCount: 0 };
    entry.totalCount += 1;
    if (isSupported) {
      entry.supportedCount += 1;
    }
    breakdown.set(primaryType, entry);

    if (!hasMixedTypes) {
      if (!seenFirstProject) {
        seenFirstProject = true;
        uniformProjectType = tags.length === 1 ? tags[0] : null;
      } else if (uniformProjectType === null || tags.length !== 1 || tags[0] !== uniformProjectType) {
        uniformProjectType = null;
        hasMixedTypes = true;
      }
    }
  }

  return {
    supportedCount,
    totalCount,
    uniformProjectType,
    typeBreakdown: Array.from(breakdown.values()).sort(
      (a, b) => b.totalCount - a.totalCount || a.type.localeCompare(b.type)
    ),
  };
}

function parseNumericVersion(version: string): number[] | null {
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(version)) {
    return null;
  }
  return version.split('.').map(Number);
}

/**
 * Compare two Minecraft version strings numerically (e.g. "1.21.11" before "26.1").
 * Non-numeric versions (snapshots, pre-releases) sort after stable releases.
 */
export function compareGameVersions(a: string, b: string): number {
  const partsA = parseNumericVersion(a);
  const partsB = parseNumericVersion(b);

  if (!partsA && !partsB) {
    return a.localeCompare(b);
  }
  if (!partsA) {
    return 1;
  }
  if (!partsB) {
    return -1;
  }

  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i++) {
    const diff = (partsA[i] ?? 0) - (partsB[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

/**
 * Pick the highest numeric Minecraft release version from a project's `game_versions` list.
 */
export function getLatestGameVersion(versions: string[]): string | null {
  if (versions.length === 0) {
    return null;
  }

  let best: string | null = null;
  let bestParts: number[] | null = null;

  for (const version of versions) {
    const parts = parseNumericVersion(version);
    if (!parts) {
      continue;
    }
    if (!bestParts) {
      best = version;
      bestParts = parts;
      continue;
    }
    const len = Math.max(parts.length, bestParts.length);
    for (let i = 0; i < len; i++) {
      const a = parts[i] ?? 0;
      const b = bestParts[i] ?? 0;
      if (a !== b) {
        if (a > b) {
          best = version;
          bestParts = parts;
        }
        break;
      }
    }
  }

  return best;
}

/**
 * Format a compact MC version summary for a release (e.g. "1.21.1" or "1.21.1 +2").
 */
export function formatGameVersionSummary(versions: string[]): string | null {
  if (versions.length === 0) {
    return null;
  }
  const latest = getLatestGameVersion(versions);
  if (!latest) {
    return null;
  }
  const extra = versions.length - 1;
  return extra > 0 ? `${latest} +${extra}` : latest;
}
