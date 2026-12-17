import {
  compareGameVersions,
  formatGameVersionSummary,
  getLatestGameVersion,
  getVersionSeries,
  isStableReleaseVersion,
} from '@/lib/version-support';
import type { Version } from '@/types/modrinth';

/** Download summary for the project's most-downloaded version. */
export interface ProjectVersionDownloadItem {
  id: string;
  versionNumber: string;
  mcSummary: string | null;
  gameVersions: string[];
  downloads: number;
  versionType: Version['version_type'];
}

/** Table row of downloads grouped by version number and loader. */
export interface GroupedVersionDownloadsRow {
  versionNumber: string;
  mcSummary: string;
  mcVersions: string;
  datePublished: string;
  totalDownloads: number;
  [loader: string]: string | number;
}

/** Chronological point in the build-downloads trend chart. */
export interface BuildTrendPoint {
  versionNumber: string;
  totalDownloads: number;
  datePublished: string;
  mcSummary: string;
  mcVersions: string;
  gameVersions: string[];
  loaders: string[];
}

/** Downloads attributed to one Minecraft version series. */
export interface McVersionDownloadsRow {
  mcVersion: string;
  downloads: number;
  buildCount: number;
  buildNames: string[];
}

/** Aggregate version and download analytics for a project page. */
export interface ProjectVersionAnalytics {
  totalVersions: number;
  releaseCount: number;
  betaCount: number;
  alphaCount: number;
  mostDownloadedVersion: ProjectVersionDownloadItem | null;
  groupedVersionDownloads: GroupedVersionDownloadsRow[];
  buildTrend: BuildTrendPoint[];
  mcVersionDownloads: McVersionDownloadsRow[];
  loaderKeys: string[];
}

interface VersionGroup {
  versionNumber: string;
  totalDownloads: number;
  gameVersions: Set<string>;
  loaderDownloads: Map<string, number>;
  earliestDate: string | null;
  earliestDateMs: number;
}

function getVersionLoaderKey(loaders: string[] | undefined): string {
  if (!loaders || loaders.length === 0) {
    return 'other';
  }
  return loaders[0];
}

function summarizeMcVersions(gameVersions: Set<string>): { mcSummary: string; mcVersions: string } {
  const mcList = Array.from(gameVersions).filter(isStableReleaseVersion);
  return {
    mcSummary: formatGameVersionSummary(mcList) ?? '',
    mcVersions: mcList.length > 4 ? `${mcList.slice(0, 4).join(', ')} (+${mcList.length - 4})` : mcList.join(', '),
  };
}

/**
 * Aggregate project versions into download totals, version groups, and Minecraft-series rows.
 *
 * @param versions - All published versions of the project.
 */
export function computeProjectVersionAnalytics(versions: Version[]): ProjectVersionAnalytics {
  let releaseCount = 0;
  let betaCount = 0;
  let alphaCount = 0;

  for (const version of versions) {
    if (version.version_type === 'release') {
      releaseCount += 1;
    } else if (version.version_type === 'beta') {
      betaCount += 1;
    } else if (version.version_type === 'alpha') {
      alphaCount += 1;
    }
  }

  const sortedByDownloads = [...versions].sort((a, b) => b.downloads - a.downloads);
  const topFile = sortedByDownloads[0];
  const mostDownloadedVersion: ProjectVersionDownloadItem | null = topFile
    ? {
        id: topFile.id,
        versionNumber: topFile.version_number || topFile.name || topFile.id,
        mcSummary: formatGameVersionSummary((topFile.game_versions ?? []).filter(isStableReleaseVersion)),
        gameVersions: topFile.game_versions ?? [],
        downloads: topFile.downloads,
        versionType: topFile.version_type,
      }
    : null;

  const byVersionNumber = new Map<string, VersionGroup>();

  for (const version of versions) {
    const versionNumber = version.version_number || version.name || version.id;
    const loaderKey = getVersionLoaderKey(version.loaders);
    const dateMs = Date.parse(version.date_published);
    let entry = byVersionNumber.get(versionNumber);
    if (!entry) {
      entry = {
        versionNumber,
        totalDownloads: 0,
        gameVersions: new Set<string>(),
        loaderDownloads: new Map<string, number>(),
        earliestDate: Number.isNaN(dateMs) ? null : version.date_published,
        earliestDateMs: Number.isNaN(dateMs) ? Number.POSITIVE_INFINITY : dateMs,
      };
      byVersionNumber.set(versionNumber, entry);
    }

    entry.totalDownloads += version.downloads;
    for (const gv of version.game_versions ?? []) {
      if (isStableReleaseVersion(gv)) {
        entry.gameVersions.add(gv);
      }
    }
    if (!Number.isNaN(dateMs) && dateMs < entry.earliestDateMs) {
      entry.earliestDateMs = dateMs;
      entry.earliestDate = version.date_published;
    }
    if (version.downloads > 0) {
      entry.loaderDownloads.set(loaderKey, (entry.loaderDownloads.get(loaderKey) ?? 0) + version.downloads);
    }
  }

  const sortedGroups = Array.from(byVersionNumber.values())
    .filter((group) => group.totalDownloads > 0 && group.loaderDownloads.size > 0)
    .sort((a, b) => b.totalDownloads - a.totalDownloads);

  const loaderSet = new Set<string>();
  for (const group of sortedGroups) {
    for (const [key, value] of group.loaderDownloads.entries()) {
      if (value > 0) {
        loaderSet.add(key);
      }
    }
  }
  const loaderKeys = Array.from(loaderSet);

  const groupedVersionDownloads: GroupedVersionDownloadsRow[] = sortedGroups.map((group) => {
    const { mcSummary, mcVersions } = summarizeMcVersions(group.gameVersions);
    const row: GroupedVersionDownloadsRow = {
      versionNumber: group.versionNumber,
      mcSummary,
      mcVersions,
      datePublished: group.earliestDate ?? '',
      totalDownloads: group.totalDownloads,
    };
    for (const loader of loaderKeys) {
      const value = group.loaderDownloads.get(loader);
      if (value !== undefined && value > 0) {
        row[loader] = value;
      }
    }
    return row;
  });

  const buildTrend: BuildTrendPoint[] = Array.from(byVersionNumber.values())
    .filter((group) => group.earliestDate !== null)
    .sort((a, b) => a.earliestDateMs - b.earliestDateMs)
    .map((group) => {
      const { mcSummary, mcVersions } = summarizeMcVersions(group.gameVersions);
      return {
        versionNumber: group.versionNumber,
        totalDownloads: group.totalDownloads,
        datePublished: group.earliestDate ?? '',
        mcSummary,
        mcVersions,
        gameVersions: Array.from(group.gameVersions),
        loaders: Array.from(group.loaderDownloads.keys()),
      };
    });

  const mcVersionMap = new Map<string, { downloads: number; buildNames: string[] }>();
  for (const group of byVersionNumber.values()) {
    if (group.totalDownloads <= 0 || group.gameVersions.size === 0) {
      continue;
    }
    const newestMcVersion = getLatestGameVersion(Array.from(group.gameVersions));
    if (!newestMcVersion) {
      continue;
    }
    const series = getVersionSeries(newestMcVersion);
    if (!series) {
      continue;
    }
    const entry = mcVersionMap.get(series) ?? { downloads: 0, buildNames: [] };
    entry.downloads += group.totalDownloads;
    entry.buildNames.push(group.versionNumber);
    mcVersionMap.set(series, entry);
  }

  const mcVersionDownloads: McVersionDownloadsRow[] = Array.from(mcVersionMap, ([mcVersion, entry]) => ({
    mcVersion,
    downloads: entry.downloads,
    buildCount: entry.buildNames.length,
    buildNames: entry.buildNames.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  })).sort((a, b) => compareGameVersions(a.mcVersion, b.mcVersion));

  return {
    totalVersions: versions.length,
    releaseCount,
    betaCount,
    alphaCount,
    mostDownloadedVersion,
    groupedVersionDownloads,
    buildTrend,
    mcVersionDownloads,
    loaderKeys,
  };
}
