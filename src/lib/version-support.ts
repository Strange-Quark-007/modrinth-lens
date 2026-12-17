import { getProjectTypeTags } from '@/lib/project-types';
import type { GameVersionTag, LoaderTag, Project } from '@/types/modrinth';

/** Summary of a stable Minecraft release and its version series. */
export interface LatestReleaseInfo {
  version: string;
  series: string;
  date: string;
  seriesVersions: string[];
}

/** Version-support counts for one project type. */
export interface AuthorVersionSupportType {
  type: string;
  supportedCount: number;
  totalCount: number;
}

/** Aggregated version-support counts across an author's projects. */
export interface AuthorVersionSupport {
  supportedCount: number;
  totalCount: number;
  uniformProjectType: string | null;
  typeBreakdown: AuthorVersionSupportType[];
}

/** Minimal Minecraft release descriptor used by release-lag tracking. */
export interface MinecraftRelease {
  /** Release line identifier (e.g. "26.1", "1.21.11"). */
  version: string;
  date: string;
  /** All stable tag versions included in this release line. */
  seriesVersions: string[];
}

function parseNumericVersion(version: string): number[] | null {
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(version)) {
    return null;
  }
  return version.split('.').map(Number);
}

/**
 * Extract the release line for a stable Minecraft version.
 *
 * Legacy `1.x` versions are distinct releases (`1.21.1` and `1.21.11` stay separate).
 * Year-based versions group patches under major.minor (`26.1`, `26.1.1`, `26.1.2` -> `26.1`).
 *
 * @param version - Minecraft version string.
 * @returns The release line identifier, or null for snapshots and pre-releases.
 */
export function getVersionSeries(version: string): string | null {
  const parts = parseNumericVersion(version.trim());
  if (!parts) {
    return null;
  }
  return parts[0] === 1 ? parts.join('.') : `${parts[0]}.${parts[1]}`;
}

/**
 * Stable numeric release versions only; excludes snapshots, pre-releases, and release candidates.
 *
 * @param version - Minecraft version string.
 * @returns True when the version parses as a stable release.
 */
export function isStableReleaseVersion(version: string): boolean {
  return getVersionSeries(version) !== null;
}

/**
 * Return true if the given version string belongs to the same release line.
 *
 * @param version - Minecraft version string.
 * @param series - Release line returned by {@link getVersionSeries}.
 */
export function isVersionInSeries(version: string, series: string): boolean {
  return getVersionSeries(version) === series;
}

/**
 * Check whether a project-listed game version belongs to a tracked release line.
 *
 * @param version - Version listed on a project or build.
 * @param release - Tracked release line.
 */
export function isVersionInRelease(
  version: string,
  release: Pick<MinecraftRelease, 'version' | 'seriesVersions'>
): boolean {
  if (release.seriesVersions.includes(version)) {
    return true;
  }
  return getVersionSeries(version) === release.version;
}

/**
 * Keep only stable releases; ignore snapshots, pre-releases, release candidates, alphas, and betas.
 *
 * @param tag - Modrinth game-version tag.
 */
export function isStableReleaseTag(tag: GameVersionTag): boolean {
  return tag.version_type === 'release' && getVersionSeries(tag.version) !== null;
}

/**
 * Return all stable release version strings from Modrinth's tag list that belong to `series`.
 *
 * @param tags - Game-version tags from Modrinth.
 * @param series - Major.minor series to match.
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
 *
 * @param tags - Game-version tags from Modrinth.
 * @returns Latest stable release info, or null when none is available.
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
 * Return the most recent `count` stable release lines, ordered newest-first.
 * Each entry's `date` is the initial release date of that line (earliest stable tag in it).
 *
 * @param tags - Game-version tags from Modrinth.
 * @param count - Maximum number of release lines to return.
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
    .sort((a, b) => b.earliestMs - a.earliestMs)
    .slice(0, count)
    .map(({ version, series, earliestDate, seriesVersions }) => ({
      version,
      series,
      date: earliestDate,
      seriesVersions,
    }));
}

/**
 * Return the most recent stable release lines, newest first.
 *
 * Patches stay inside their release line (`26.1.1` and `26.1.2` belong to `26.1`),
 * while legacy `1.x` releases stay distinct. Modrinth's `major` flag is not used
 * for grouping because it is set on stable patch tags too.
 *
 * @param tags - Game-version tags from Modrinth.
 * @param count - Maximum number of release lines to return.
 */
export function getRecentMajorReleases(tags: GameVersionTag[] | null | undefined, count = 6): MinecraftRelease[] {
  return getRecentReleaseSeries(tags, count).map(({ series, date, seriesVersions }) => ({
    version: series,
    date,
    seriesVersions,
  }));
}

/**
 * A project supports the latest version if it lists the exact latest version
 * or any patch in the same major.minor series.
 *
 * @param gameVersions - Versions listed on the project.
 * @param series - Major.minor series to check.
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
 *
 * @param projects - Projects owned by the author.
 * @param series - Major.minor series to check.
 * @param loaderTags - Loader tags used to infer plugin/datapack project types.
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

function compareNumericParts(partsA: number[], partsB: number[]): number {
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
 * Compare two Minecraft version strings numerically (e.g. "1.21.11" before "26.1").
 * Non-numeric versions (snapshots, pre-releases) sort after stable releases.
 *
 * @param a - First version string.
 * @param b - Second version string.
 * @returns Negative when `a` sorts before `b`, positive when after, zero when equal.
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

  return compareNumericParts(partsA, partsB);
}

/**
 * Pick the highest numeric Minecraft release version from a project's `game_versions` list.
 *
 * @param versions - Candidate game version strings.
 * @returns Highest numeric version, or null when none are numeric.
 */
export function getLatestGameVersion(versions: string[]): string | null {
  let best: string | null = null;
  let bestParts: number[] | null = null;

  for (const version of versions) {
    const parts = parseNumericVersion(version);
    if (!parts) {
      continue;
    }
    if (!bestParts || compareNumericParts(parts, bestParts) > 0) {
      best = version;
      bestParts = parts;
    }
  }

  return best;
}

/**
 * Format a compact MC version summary for a release (e.g. "1.21.1" or "1.21.1 +2").
 *
 * @param versions - Supported game versions.
 * @returns Compact summary, or null when no numeric version exists.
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
