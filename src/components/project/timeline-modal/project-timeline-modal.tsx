'use client';

import { useMemo } from 'react';

import { Text } from '@/components/typography/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useModrinthProjectVersions } from '@/hooks/modrinth/useProjects';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

import { buildTimelineSteps } from './build-timeline-steps';
import { ProjectTimelineContent } from './project-timeline-content';
import { calculateProjectTimeline } from './timeline-calculations';
import { TimelineSkeleton } from './timeline-skeleton';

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
          <TimelineSkeleton />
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
            <ProjectTimelineContent project={project} timeline={timeline} steps={steps} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
