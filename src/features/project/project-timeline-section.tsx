import { AlertTriangle, Info } from 'lucide-react';

import type { ProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { TimelineDisclaimer } from '@/components/project/timeline-modal/timeline-disclaimer';
import { type TimelineStep, TimelineStepper } from '@/components/project/timeline-modal/timeline-stepper';
import { TimelineSummaryCards } from '@/components/project/timeline-modal/timeline-summary-cards';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

interface ProjectTimelineSectionProps {
  project?: Project | null;
  timeline: ProjectTimeline | null;
  steps: TimelineStep[];
  isLoading: boolean;
  isVersionsLoading: boolean;
  error: Error | null;
}

export function ProjectTimelineSection({
  project,
  timeline,
  steps,
  isLoading,
  isVersionsLoading,
  error,
}: ProjectTimelineSectionProps) {
  const { t, richT } = useT();

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
          {t('project.timeline.heading')}
        </Heading>
        <Text variant="small" muted className="text-sm">
          {t('timeline.subtitle')}
        </Text>
      </div>

      {isLoading || isVersionsLoading ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-22 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-44 w-full rounded-lg" />
        </div>
      ) : error ? (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-destructive"
        >
          {t('timeline.error', { message: error.message })}
        </Text>
      ) : project && timeline ? (
        <div className="space-y-4">
          <TimelineSummaryCards
            emptyDraftMs={timeline.emptyDraftMs}
            uploadToApprovalMs={timeline.uploadToApprovalMs}
            totalAgeMs={timeline.totalAgeMs}
          />

          {timeline.deletedInitialVersion && timeline.earliestVersionLabel && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                {richT('timeline.deletedFirstNote', {
                  version: timeline.earliestVersionLabel,
                  classNames: { code: 'rounded bg-amber-500/15 px-1 py-0.5 font-mono text-xs' },
                })}
              </span>
            </div>
          )}

          {timeline.versionCount === 0 && (
            <Text variant="small" muted className="block text-sm">
              {t('timeline.noVersions')}
            </Text>
          )}

          <TimelineStepper steps={steps} />

          {!project.approved && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t('timeline.missingApprovedNote')}</span>
            </div>
          )}

          <TimelineDisclaimer />
        </div>
      ) : null}
    </section>
  );
}
