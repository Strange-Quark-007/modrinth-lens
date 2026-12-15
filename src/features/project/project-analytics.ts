import { formatGameVersionSummary } from '@/lib/version-support';
import type { Version } from '@/types/modrinth';

export interface ProjectVersionDownloadItem {
  id: string;
  versionNumber: string;
  mcSummary: string | null;
  gameVersions: string[];
  downloads: number;
  versionType: Version['version_type'];
}

export interface GroupedVersionDownloadsRow {
  versionNumber: string;
  mcSummary: string;
  mcVersions: string;
  totalDownloads: number;
  [loader: string]: string | number;
}

export interface VersionDownloadsTrendPoint {
  versionNumber: string;
  totalDownloads: number;
  datePublished: string;
  mcSummary: string;
  mcVersions: string;
  gameVersions: string[];
  loaders: string[];
}

export interface ProjectVersionAnalytics {
  totalVersions: number;
  releaseCount: number;
  betaCount: number;
  alphaCount: number;
  mostDownloadedVersion: ProjectVersionDownloadItem | null;
  groupedVersionDownloads: GroupedVersionDownloadsRow[];
  versionTrend: VersionDownloadsTrendPoint[];
  loaderKeys: string[];
}

interface VersionGroup {
  versionNumber: string;
  totalDownloads: number;
  gameVersions: Set<string>;
  loaderDownloads: Map<string, number>;
  loaders: Set<string>;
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
  const mcList = Array.from(gameVersions);
  return {
    mcSummary: formatGameVersionSummary(mcList) ?? '',
    mcVersions: mcList.length > 4 ? `${mcList.slice(0, 4).join(', ')} (+${mcList.length - 4})` : mcList.join(', '),
  };
}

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
        mcSummary: formatGameVersionSummary(topFile.game_versions ?? []),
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
        loaders: new Set<string>(),
        earliestDate: Number.isNaN(dateMs) ? null : version.date_published,
        earliestDateMs: Number.isNaN(dateMs) ? Number.POSITIVE_INFINITY : dateMs,
      };
      byVersionNumber.set(versionNumber, entry);
    }

    entry.totalDownloads += version.downloads;
    for (const gv of version.game_versions ?? []) {
      entry.gameVersions.add(gv);
    }
    for (const loader of version.loaders ?? []) {
      entry.loaders.add(loader);
    }
    if (!Number.isNaN(dateMs) && dateMs < entry.earliestDateMs) {
      entry.earliestDateMs = dateMs;
      entry.earliestDate = version.date_published;
    }
    if (version.downloads > 0) {
      entry.loaderDownloads.set(loaderKey, (entry.loaderDownloads.get(loaderKey) ?? 0) + version.downloads);
    }
  }

  const topGroups = Array.from(byVersionNumber.values())
    .filter((group) => group.totalDownloads > 0 && group.loaderDownloads.size > 0)
    .sort((a, b) => b.totalDownloads - a.totalDownloads)
    .slice(0, 6);

  const loaderSet = new Set<string>();
  for (const group of topGroups) {
    for (const [key, value] of group.loaderDownloads.entries()) {
      if (value > 0) {
        loaderSet.add(key);
      }
    }
  }
  const loaderKeys = Array.from(loaderSet);

  const groupedVersionDownloads: GroupedVersionDownloadsRow[] = topGroups.map((group) => {
    const { mcSummary, mcVersions } = summarizeMcVersions(group.gameVersions);
    const row: GroupedVersionDownloadsRow = {
      versionNumber: group.versionNumber,
      mcSummary,
      mcVersions,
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

  const versionTrend: VersionDownloadsTrendPoint[] = Array.from(byVersionNumber.values())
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
        loaders: Array.from(group.loaders),
      };
    });

  return {
    totalVersions: versions.length,
    releaseCount,
    betaCount,
    alphaCount,
    mostDownloadedVersion,
    groupedVersionDownloads,
    versionTrend,
    loaderKeys,
  };
}
