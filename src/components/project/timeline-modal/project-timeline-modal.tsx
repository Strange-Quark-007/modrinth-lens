'use client';

import { AlertTriangle, CheckCircle2, Clock, FilePlus2, Info, Upload } from 'lucide-react';
import { useMemo } from 'react';

import { Text } from '@/components/typography/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthProjectVersions } from '@/hooks/modrinth/useProjects';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import { getEarliestVersion } from '@/lib/utils';
import type { Project } from '@/types/modrinth';

import { TimelineDisclaimer } from './timeline-disclaimer';
import { type TimelineStep, TimelineStepper } from './timeline-stepper';
import { TimelineSummaryCards } from './timeline-summary-cards';

interface ProjectTimelineModalProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectTimelineModal({ project, open, onOpenChange }: ProjectTimelineModalProps) {
  const { t, richT } = useT();
  const versionsQuery = useModrinthProjectVersions(project.id, open);

  const timeline = useMemo(() => {
    const versions = versionsQuery.data ?? [];
    const earliestVersion = getEarliestVersion(versions);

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
      deletedInitialVersion,
      emptyDraftMs,
      uploadToQueueMs,
      uploadToApprovalMs,
      validQueued,
      queueToApprovalMs,
      totalAgeMs,
      uploadsBeforeApproval,
      moreVersionsBeforeQueue,
      versionCount: versions.length,
    };
  }, [versionsQuery.data, project.published, project.approved, project.queued]);

  const uploadNote =
    timeline.uploadsBeforeApproval > 1
      ? t('timeline.connector.uploads', { count: timeline.uploadsBeforeApproval })
      : timeline.uploadsBeforeApproval === 1
        ? t('timeline.connector.uploadSingle')
        : null;

  const uploadToQueueNote =
    timeline.moreVersionsBeforeQueue > 1
      ? t('timeline.connector.moreVersions', { count: timeline.moreVersionsBeforeQueue })
      : timeline.moreVersionsBeforeQueue === 1
        ? t('timeline.connector.moreVersionSingle')
        : null;

  const steps: TimelineStep[] = [
    {
      key: 'created',
      icon: FilePlus2,
      iconClass:
        'border-violet-500/60 bg-violet-500/20 text-violet-700 dark:border-violet-400/50 dark:bg-violet-500/25 dark:text-violet-300',
      label: t('timeline.stage.created'),
      timestamp: project.published,
      connector:
        timeline.emptyDraftMs !== null
          ? `+ ${formatDurationMs(timeline.emptyDraftMs)} ${t('timeline.metric.emptyDraft').toLowerCase()}`
          : null,
    },
    ...(timeline.earliestVersion
      ? [
          {
            key: 'upload',
            icon: Upload,
            iconClass:
              'border-sky-500/60 bg-sky-500/20 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-300',
            label: t('timeline.stage.firstUpload'),
            sublabel:
              timeline.earliestVersion.version_number || timeline.earliestVersion.name || timeline.earliestVersion.id,
            timestamp: timeline.earliestVersion.date_published,
            connector: timeline.validQueued
              ? timeline.uploadToQueueMs !== null
                ? `+ ${formatDurationMs(timeline.uploadToQueueMs)}`
                : null
              : timeline.uploadToApprovalMs !== null
                ? `+ ${formatDurationMs(timeline.uploadToApprovalMs)}`
                : null,
            connectorNote: timeline.validQueued ? uploadToQueueNote : uploadNote,
          },
        ]
      : []),
    ...(timeline.validQueued && project.queued
      ? [
          {
            key: 'queued',
            icon: Clock,
            iconClass:
              'border-amber-500/60 bg-amber-500/20 text-amber-700 dark:border-amber-400/50 dark:bg-amber-500/25 dark:text-amber-300',
            label: t('timeline.stage.queued'),
            info: richT('timeline.stage.queuedInfo'),
            infoLabel: t('timeline.stage.queued'),
            timestamp: project.queued,
            connector:
              timeline.queueToApprovalMs !== null
                ? `+ ${t('timeline.connector.latestCycle', { duration: formatDurationMs(timeline.queueToApprovalMs) })}`
                : null,
          },
        ]
      : []),
    ...(project.approved
      ? [
          {
            key: 'approved',
            icon: CheckCircle2,
            iconClass:
              'border-green-500/70 bg-green-500/20 text-green-700 dark:border-green-400/60 dark:bg-green-500/25 dark:text-green-300',
            label: t('timeline.stage.approved'),
            timestamp: project.approved,
            connector: null,
          },
        ]
      : []),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-6 sm:p-7">
        <DialogHeader className="gap-1">
          <DialogTitle className="truncate pr-8 text-lg font-semibold" title={project.title}>
            <Text as="span" variant="inherit">
              {t('timeline.title', { title: project.title })}
            </Text>
          </DialogTitle>
          <DialogDescription className="text-sm">
            <Text as="span" variant="inherit">
              {t('timeline.subtitle')}
            </Text>
          </DialogDescription>
        </DialogHeader>

        {versionsQuery.error && (
          <Text
            as="p"
            variant="small"
            className="rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-destructive"
          >
            {t('timeline.error', { message: versionsQuery.error.message })}
          </Text>
        )}

        {versionsQuery.isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-22 rounded-lg" />
              ))}
            </div>
            <Skeleton className="h-44 w-full rounded-lg" />
          </div>
        ) : (
          <div className="space-y-5">
            <TimelineSummaryCards
              emptyDraftMs={timeline.emptyDraftMs}
              uploadToApprovalMs={timeline.uploadToApprovalMs}
              totalAgeMs={timeline.totalAgeMs}
            />

            {timeline.deletedInitialVersion && timeline.earliestVersion && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <Text as="span" variant="inherit">
                  {richT('timeline.deletedFirstNote', {
                    version:
                      timeline.earliestVersion.version_number ||
                      timeline.earliestVersion.name ||
                      timeline.earliestVersion.id,
                    classNames: { code: 'rounded bg-amber-500/15 px-1 py-0.5 font-mono text-xs' },
                  })}
                </Text>
              </div>
            )}

            {!versionsQuery.error && timeline.versionCount === 0 && (
              <Text variant="small" muted className="block text-sm">
                {t('timeline.noVersions')}
              </Text>
            )}

            <TimelineStepper steps={steps} />

            {!project.approved && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <Text as="span" variant="inherit">
                  {t('timeline.missingApprovedNote')}
                </Text>
              </div>
            )}

            <TimelineDisclaimer />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
