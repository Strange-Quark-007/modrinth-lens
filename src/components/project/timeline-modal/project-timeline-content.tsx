'use client';

import { AlertTriangle, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Text } from '@/components/typography/text';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import type { ProjectTimeline } from './timeline-calculations';
import { TimelineDisclaimer } from './timeline-disclaimer';
import { type TimelineStep, TimelineStepper } from './timeline-stepper';
import { TimelineSummaryCards } from './timeline-summary-cards';

const NOTE_CLASS =
  'flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300';

interface TimelineNoteProps {
  icon: LucideIcon;
  children: ReactNode;
}

function TimelineNote({ icon: Icon, children }: TimelineNoteProps) {
  return (
    <div className={NOTE_CLASS}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

interface ProjectTimelineContentProps {
  project: Project;
  timeline: ProjectTimeline;
  steps: TimelineStep[];
}

export function ProjectTimelineContent({ project, timeline, steps }: ProjectTimelineContentProps) {
  const { t, richT } = useT();

  return (
    <>
      <TimelineSummaryCards
        emptyDraftMs={timeline.emptyDraftMs}
        uploadToApprovalMs={timeline.uploadToApprovalMs}
        totalAgeMs={timeline.totalAgeMs}
      />

      {timeline.deletedInitialVersion && timeline.earliestVersionLabel && (
        <TimelineNote icon={AlertTriangle}>
          {richT('timeline.deletedFirstNote', {
            version: timeline.earliestVersionLabel,
            classNames: { code: 'rounded bg-amber-500/15 px-1 py-0.5 font-mono text-xs' },
          })}
        </TimelineNote>
      )}

      {timeline.versionCount === 0 && (
        <Text variant="small" muted className="block text-sm">
          {t('timeline.noVersions')}
        </Text>
      )}

      <TimelineStepper steps={steps} />

      {!project.approved && <TimelineNote icon={Info}>{t('timeline.missingApprovedNote')}</TimelineNote>}

      <TimelineDisclaimer />
    </>
  );
}
