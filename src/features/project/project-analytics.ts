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

export interface ProjectVersionAnalytics {
  totalVersions: number;
  releaseCount: number;
  betaCount: number;
  alphaCount: number;
  mostDownloadedVersion: ProjectVersionDownloadItem | null;
  groupedVersionDownloads: GroupedVersionDownloadsRow[];
  loaderKeys: string[];
}

interface VersionGroup {
  versionNumber: string;
  totalDownloads: number;
  gameVersions: Set<string>;
  loaderDownloads: Map<string, number>;
}

function getVersionLoaderKey(loaders: string[] | undefined): string {
  if (!loaders || loaders.length === 0) {
    return 'other';
  }
  return loaders[0];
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
    let entry = byVersionNumber.get(versionNumber);
    if (!entry) {
      entry = {
        versionNumber,
        totalDownloads: 0,
        gameVersions: new Set<string>(),
        loaderDownloads: new Map<string, number>(),
      };
      byVersionNumber.set(versionNumber, entry);
    }

    entry.totalDownloads += version.downloads;
    for (const gv of version.game_versions ?? []) {
      entry.gameVersions.add(gv);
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
    const mcList = Array.from(group.gameVersions);
    const mcSummary = formatGameVersionSummary(mcList) ?? '';
    const mcVersions =
      mcList.length > 4 ? `${mcList.slice(0, 4).join(', ')} (+${mcList.length - 4})` : mcList.join(', ');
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

  return {
    totalVersions: versions.length,
    releaseCount,
    betaCount,
    alphaCount,
    mostDownloadedVersion,
    groupedVersionDownloads,
    loaderKeys,
  };
}
