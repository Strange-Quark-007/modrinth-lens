'use client';

import { AlertTriangle, Info } from 'lucide-react';
import { useMemo } from 'react';

import { Text } from '@/components/typography/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthProjectVersions } from '@/hooks/modrinth/useProjects';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import { buildTimelineSteps } from './build-timeline-steps';
import { calculateProjectTimeline } from './timeline-calculations';
import { TimelineDisclaimer } from './timeline-disclaimer';
import { TimelineStepper } from './timeline-stepper';
import { TimelineSummaryCards } from './timeline-summary-cards';

interface ProjectTimelineModalProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectTimelineModal({ project, open, onOpenChange }: ProjectTimelineModalProps) {
  const { t, richT } = useT();
  const versionsQuery = useModrinthProjectVersions(project.id, open);

  const timeline = useMemo(
    () => calculateProjectTimeline(project, versionsQuery.data ?? []),
    [project, versionsQuery.data]
  );

  const steps = buildTimelineSteps({ project, timeline, t, richT });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-6 sm:p-7">
        <DialogHeader className="gap-1">
          <DialogTitle className="truncate pr-8 text-lg font-semibold" title={project.title}>
            {t('timeline.title', { title: project.title })}
          </DialogTitle>
          <DialogDescription className="text-sm">{t('timeline.subtitle')}</DialogDescription>
        </DialogHeader>

        {versionsQuery.isLoading ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-22 rounded-lg" />
              ))}
            </div>
            <Skeleton className="h-44 w-full rounded-lg" />
          </div>
        ) : versionsQuery.error ? (
          <Text
            as="p"
            variant="small"
            className="rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-destructive"
          >
            {t('timeline.error', { message: versionsQuery.error.message })}
          </Text>
        ) : (
          <div className="space-y-5">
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
        )}
      </DialogContent>
    </Dialog>
  );
}
