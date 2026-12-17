import { isVersionInRelease, type MinecraftRelease } from '@/lib/version-support';
import type { Project, Version } from '@/types/modrinth';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Support state of a tracked Minecraft release. */
export type ReleaseLagStatus = 'supported' | 'unsupported' | 'pending';

/** Lag measurement for one tracked Minecraft release. */
export interface ReleaseLagTrack {
  version: string;
  releaseDate: string;
  status: ReleaseLagStatus;
  lagDays: number | null;
  firstVersionName: string | null;
  loaders: string[];
  firstBuildDate: string | null;
}

/** Aggregated release-lag measurement across tracked Minecraft releases. */
export interface ProjectReleaseLag {
  tracks: ReleaseLagTrack[];
  medianLagDays: number | null;
  supportedCount: number;
  allSameDay: boolean;
}

/** Inputs for {@link computeProjectReleaseLag}. */
export interface ComputeProjectReleaseLagArgs {
  project: Project;
  versions: Version[];
  releases: MinecraftRelease[];
}

function parseDateMs(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function getVersionName(version: Version): string {
  return version.version_number || version.name || version.id;
}

function getMedian(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Earliest time the project existed: its publish date or its oldest visible
 * version, whichever is earlier. Releases before this are ignored.
 *
 * @param project - Project metadata.
 * @param versions - Published versions of the project.
 */
export function getProjectStartMs(project: Project, versions: Version[]): number | null {
  const publishedMs = parseDateMs(project.published);
  let earliestVersionMs: number | null = null;
  for (const version of versions) {
    const dateMs = parseDateMs(version.date_published);
    if (dateMs !== null && (earliestVersionMs === null || dateMs < earliestVersionMs)) {
      earliestVersionMs = dateMs;
    }
  }

  const startCandidates = [publishedMs, earliestVersionMs].filter((value): value is number => value !== null);
  return startCandidates.length > 0 ? Math.min(...startCandidates) : null;
}

/**
 * Match a project's published versions against the tracked major Minecraft
 * releases and measure how many days passed before each release got a build.
 *
 * Releases older than the project itself are dropped so new projects don't
 * show artificial lag. Releases the project predates but never supported stay
 * in the list as empty tracks. Projects that match no tracked release return
 * null so the section stays hidden.
 *
 * @param args - Project, versions, and tracked major releases.
 */
export function computeProjectReleaseLag({
  project,
  versions,
  releases,
}: ComputeProjectReleaseLagArgs): ProjectReleaseLag | null {
  if (releases.length === 0) {
    return null;
  }

  const datedVersions = versions
    .map((version) => ({ version, dateMs: parseDateMs(version.date_published) }))
    .filter((entry): entry is { version: Version; dateMs: number } => entry.dateMs !== null)
    .sort((a, b) => a.dateMs - b.dateMs);

  const projectStartMs = getProjectStartMs(project, versions);

  const latestReleaseVersion = releases[0]?.version;

  const tracks: ReleaseLagTrack[] = [];
  for (const release of releases) {
    const releaseMs = parseDateMs(release.date);
    if (releaseMs === null) {
      continue;
    }
    if (projectStartMs !== null && releaseMs < projectStartMs) {
      continue;
    }

    const firstSupporting = datedVersions.find(({ version }) =>
      (version.game_versions ?? []).some((gameVersion) => isVersionInRelease(gameVersion, release))
    );

    if (firstSupporting) {
      const lagDays = Math.max(0, Math.round((firstSupporting.dateMs - releaseMs) / DAY_MS));
      tracks.push({
        version: release.version,
        releaseDate: release.date,
        status: 'supported',
        lagDays,
        firstVersionName: getVersionName(firstSupporting.version),
        loaders: firstSupporting.version.loaders ?? [],
        firstBuildDate: firstSupporting.version.date_published,
      });
    } else {
      tracks.push({
        version: release.version,
        releaseDate: release.date,
        status: release.version === latestReleaseVersion ? 'pending' : 'unsupported',
        lagDays: null,
        firstVersionName: null,
        loaders: [],
        firstBuildDate: null,
      });
    }
  }

  if (tracks.length === 0 || !tracks.some((track) => track.status === 'supported')) {
    return null;
  }

  const lagValues = tracks
    .filter((track) => track.status === 'supported' && track.lagDays !== null)
    .map((track) => track.lagDays as number);

  return {
    tracks,
    medianLagDays: getMedian(lagValues),
    supportedCount: lagValues.length,
    allSameDay: lagValues.length > 0 && lagValues.every((days) => days === 0),
  };
}
