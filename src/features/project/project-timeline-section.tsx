import { ProjectTimelineContent } from '@/components/project/timeline-modal/project-timeline-content';
import type { ProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { TimelineSkeleton } from '@/components/project/timeline-modal/timeline-skeleton';
import type { TimelineStep } from '@/components/project/timeline-modal/timeline-stepper';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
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
  const { t } = useT();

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
        <TimelineSkeleton />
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
          <ProjectTimelineContent project={project} timeline={timeline} steps={steps} />
        </div>
      ) : null}
    </section>
  );
}
