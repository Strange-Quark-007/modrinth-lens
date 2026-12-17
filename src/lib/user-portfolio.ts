import { getProjectTypeTags } from '@/lib/project-types';
import type { LoaderTag, Project } from '@/types/modrinth';
import type { TopProjectShare, UserPortfolioStats } from '@/types/types';

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Determine whether a project has been inactive for more than one year.
 *
 * @param project - Project to check.
 * @param nowMs - Current time in milliseconds. Without it, projects are never treated as inactive.
 */
export function isProjectInactive(project: Project, nowMs?: number): boolean {
  if (nowMs === undefined) {
    return false;
  }
  const updatedMs = new Date(project.updated).getTime();
  return !Number.isNaN(updatedMs) && updatedMs < nowMs - ONE_YEAR_MS;
}

/**
 * Compute portfolio statistics for an author's projects.
 *
 * @param projects - Projects owned by the author.
 * @param nowMs - Current time in milliseconds used for active/inactive counts.
 * @param loaderTags - Loader tags used to infer project types.
 * @returns Aggregate portfolio stats.
 */
export function computeUserPortfolioStats(
  projects: Project[],
  nowMs?: number,
  loaderTags?: LoaderTag[]
): UserPortfolioStats {
  const totalProjects = projects.length;
  let totalDownloads = 0;
  let totalVersions = 0;
  let activeCount = 0;
  let inactiveCount = 0;
  let archivedCount = 0;
  let lastUpdatedMs = 0;
  let lastUpdatedAt: string | null = null;

  const typeCounts: Record<string, number> = {};
  const cutoffMs = (nowMs ?? 0) - ONE_YEAR_MS;

  for (const project of projects) {
    totalDownloads += project.downloads;
    totalVersions += project.versions.length;

    if (project.status === 'archived') {
      archivedCount += 1;
    }

    const updatedMs = new Date(project.updated).getTime();
    if (!Number.isNaN(updatedMs)) {
      if (updatedMs > lastUpdatedMs) {
        lastUpdatedMs = updatedMs;
        lastUpdatedAt = project.updated;
      }
      if (nowMs !== undefined) {
        if (updatedMs >= cutoffMs) {
          activeCount += 1;
        } else {
          inactiveCount += 1;
        }
      }
    }

    for (const type of getProjectTypeTags(project, loaderTags)) {
      typeCounts[type] = (typeCounts[type] ?? 0) + 1;
    }
  }

  const topProjects: TopProjectShare[] =
    totalDownloads > 0
      ? [...projects]
          .sort((a, b) => b.downloads - a.downloads)
          .slice(0, 5)
          .map((project) => ({
            id: project.id,
            title: project.title,
            downloads: project.downloads,
            sharePercent: (project.downloads / totalDownloads) * 100,
          }))
      : [];

  const topSharePercent = topProjects.length > 0 ? topProjects.reduce((sum, item) => sum + item.sharePercent, 0) : null;

  return {
    totalProjects,
    totalDownloads,
    totalVersions,
    avgDownloads: totalProjects > 0 ? Math.round(totalDownloads / totalProjects) : 0,
    topProjects,
    topSharePercent,
    activeCount,
    inactiveCount,
    archivedCount,
    activePercent: totalProjects > 0 && nowMs !== undefined ? (activeCount / totalProjects) * 100 : null,
    lastUpdatedAt,
    typeCounts,
  };
}
