import { getEarliestVersion } from '@/lib/utils';
import type { Project, Version } from '@/types/modrinth';

/** Derived timestamps and durations for the project publication timeline. */
export interface ProjectTimeline {
  earliestVersion: Version | null;
  earliestVersionLabel: string | undefined;
  deletedInitialVersion: boolean;
  emptyDraftMs: number | null;
  uploadToQueueMs: number | null;
  uploadToApprovalMs: number | null;
  validQueued: boolean;
  queuedBeforeUpload: boolean;
  draftToQueueMs: number | null;
  queueToUploadMs: number | null;
  queueToApprovalMs: number | null;
  totalAgeMs: number | null;
  uploadsBeforeApproval: number;
  moreVersionsBeforeQueue: number;
  versionCount: number;
}

/**
 * Calculate timeline stages and durations from visible project timestamps.
 *
 * @param project - Project metadata with published, queued, and approved dates.
 * @param versions - Published versions of the project.
 */
export function calculateProjectTimeline(project: Project, versions: Version[]): ProjectTimeline {
  const earliestVersion = getEarliestVersion(versions);
  const earliestVersionLabel = earliestVersion
    ? earliestVersion.version_number || earliestVersion.name || earliestVersion.id
    : undefined;

  const publishedMs = project.published ? new Date(project.published).getTime() : NaN;
  const approvedMs = project.approved ? new Date(project.approved).getTime() : NaN;
  const queuedMs = project.queued ? new Date(project.queued).getTime() : NaN;
  const earliestMs = earliestVersion ? new Date(earliestVersion.date_published).getTime() : NaN;

  const hasPublished = !Number.isNaN(publishedMs);
  const hasApproved = !Number.isNaN(approvedMs);
  const hasQueued = !Number.isNaN(queuedMs);
  const hasEarliest = !Number.isNaN(earliestMs);

  const deletedInitialVersion = hasEarliest && hasApproved && earliestMs > approvedMs;
  const emptyDraftMs = hasPublished && hasEarliest && earliestMs >= publishedMs ? earliestMs - publishedMs : null;
  const uploadToApprovalMs = hasEarliest && hasApproved && !deletedInitialVersion ? approvedMs - earliestMs : null;
  const validQueued = hasQueued && hasApproved && queuedMs <= approvedMs;
  const queuedBeforeUpload = validQueued && hasEarliest && queuedMs < earliestMs;
  const draftToQueueMs = queuedBeforeUpload && hasPublished && queuedMs >= publishedMs ? queuedMs - publishedMs : null;
  const queueToUploadMs = queuedBeforeUpload ? earliestMs - queuedMs : null;
  const uploadToQueueMs = validQueued && hasEarliest && queuedMs >= earliestMs ? queuedMs - earliestMs : null;
  const queueToApprovalMs = validQueued ? approvedMs - queuedMs : null;
  const totalAgeMs = hasPublished && hasApproved && approvedMs >= publishedMs ? approvedMs - publishedMs : null;

  const uploadsBeforeApproval = hasApproved
    ? versions.filter((v) => {
        const ms = new Date(v.date_published).getTime();
        return !Number.isNaN(ms) && ms <= approvedMs;
      }).length
    : 0;

  const moreVersionsBeforeQueue =
    validQueued && hasEarliest
      ? versions.filter((v) => {
          const ms = new Date(v.date_published).getTime();
          return !Number.isNaN(ms) && ms > earliestMs && ms <= queuedMs;
        }).length
      : 0;

  return {
    earliestVersion,
    earliestVersionLabel,
    deletedInitialVersion,
    emptyDraftMs,
    uploadToQueueMs,
    uploadToApprovalMs,
    validQueued,
    queuedBeforeUpload,
    draftToQueueMs,
    queueToUploadMs,
    queueToApprovalMs,
    totalAgeMs,
    uploadsBeforeApproval,
    moreVersionsBeforeQueue,
    versionCount: versions.length,
  };
}
