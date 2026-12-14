import { CheckCircle2, Clock, FilePlus2, Upload } from 'lucide-react';

import type { RichTranslationFunction, TranslationFunction } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { Project } from '@/types/modrinth';

import type { ProjectTimeline } from './timeline-calculations';
import type { TimelineStep } from './timeline-stepper';

interface BuildTimelineStepsParams {
  project: Project;
  timeline: ProjectTimeline;
  t: TranslationFunction;
  richT: RichTranslationFunction;
}

function getUploadCountNote(
  count: number,
  pluralKey: string,
  singleKey: string,
  t: TranslationFunction
): string | null {
  if (count > 1) {
    return t(pluralKey, { count });
  }
  if (count === 1) {
    return t(singleKey);
  }
  return null;
}

export function buildTimelineSteps({ project, timeline, t, richT }: BuildTimelineStepsParams): TimelineStep[] {
  const uploadNote = getUploadCountNote(
    timeline.uploadsBeforeApproval,
    'timeline.connector.uploads',
    'timeline.connector.uploadSingle',
    t
  );
  const uploadToQueueNote = getUploadCountNote(
    timeline.moreVersionsBeforeQueue,
    'timeline.connector.moreVersions',
    'timeline.connector.moreVersionSingle',
    t
  );

  const uploadDuration = timeline.validQueued ? timeline.uploadToQueueMs : timeline.uploadToApprovalMs;
  const uploadConnector = uploadDuration !== null ? `+ ${formatDurationMs(uploadDuration)}` : null;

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
          ? `+ ${t('timeline.connector.beforeFirstUpload', { duration: formatDurationMs(timeline.emptyDraftMs) })}`
          : null,
    },
  ];

  if (timeline.earliestVersion) {
    steps.push({
      key: 'upload',
      icon: Upload,
      iconClass:
        'border-sky-500/60 bg-sky-500/20 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-300',
      label: t('timeline.stage.firstUpload'),
      sublabel: timeline.earliestVersionLabel,
      timestamp: timeline.earliestVersion.date_published,
      connector: uploadConnector,
      connectorNote: timeline.validQueued ? uploadToQueueNote : uploadNote,
    });
  }

  if (timeline.validQueued && project.queued) {
    steps.push({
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
    });
  }

  if (project.approved) {
    steps.push({
      key: 'approved',
      icon: CheckCircle2,
      iconClass:
        'border-green-500/70 bg-green-500/20 text-green-700 dark:border-green-400/60 dark:bg-green-500/25 dark:text-green-300',
      label: t('timeline.stage.approved'),
      timestamp: project.approved,
      connector: null,
    });
  }

  return steps;
}
