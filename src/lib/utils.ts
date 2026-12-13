import type { Version } from '@/types/modrinth';

/**
 * Compute elapsed milliseconds between two ISO timestamps, returning null when missing, invalid, or non-positive.
 */
export function getPositiveDiffMs(startIso?: string | null, endIso?: string | null): number | null {
  if (!startIso || !endIso) {
    return null;
  }
  const diff = new Date(endIso).getTime() - new Date(startIso).getTime();
  return !Number.isNaN(diff) && diff > 0 ? diff : null;
}

/**
 * Find the earliest published version from a project's version list.
 */
export function getEarliestVersion(versions: Version[]): Version | null {
  let earliest: Version | null = null;
  let earliestMs = Infinity;

  for (const version of versions) {
    const ms = new Date(version.date_published).getTime();
    if (!Number.isNaN(ms) && ms < earliestMs) {
      earliestMs = ms;
      earliest = version;
    }
  }

  return earliest;
}
