'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';

import { buildTimelineSteps } from '@/components/project/timeline-modal/build-timeline-steps';
import { calculateProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { Text } from '@/components/typography/text';
import {
  useModrinthProject,
  useModrinthProjectMembers,
  useModrinthProjectVersions,
} from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { getLatestGameVersion } from '@/lib/version-support';

import { computeProjectVersionAnalytics } from './project-analytics';
import { ProjectHeader } from './project-header';
import { ProjectStatsCards } from './project-stats-cards';
import { ProjectTimelineSection } from './project-timeline-section';
import { ProjectVersionDownloadsChart } from './project-version-downloads-chart';

interface ProjectRouteParams extends Record<string, string | string[]> {
  slug: string;
}

export function ProjectPage() {
  const params = useParams<ProjectRouteParams>();
  const slug = params.slug ? decodeURIComponent(params.slug) : '';
  const { t, richT } = useT();
  const nowMs = useNowMs();

  const projectQuery = useModrinthProject(slug);
  const project = projectQuery.data;
  const versionsQuery = useModrinthProjectVersions(slug, Boolean(slug));
  const membersQuery = useModrinthProjectMembers(slug, Boolean(slug));

  const timeline = useMemo(
    () => (project ? calculateProjectTimeline(project, versionsQuery.data ?? []) : null),
    [project, versionsQuery.data]
  );

  const analytics = useMemo(() => computeProjectVersionAnalytics(versionsQuery.data ?? []), [versionsQuery.data]);

  const steps = useMemo(
    () => (project && timeline ? buildTimelineSteps({ project, timeline, t, richT }) : []),
    [project, timeline, t, richT]
  );

  const isLoading = projectQuery.isLoading;
  const isVersionsLoading = versionsQuery.isLoading;
  const latestGameVersion = project ? getLatestGameVersion(project.game_versions) : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {projectQuery.error && (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"
        >
          {t('project.error', { message: projectQuery.error.message })}
        </Text>
      )}

      <ProjectHeader slug={slug} project={project} members={membersQuery.data} isLoading={isLoading} />

      <ProjectStatsCards
        project={project}
        analytics={analytics}
        latestGameVersion={latestGameVersion}
        isLoading={isLoading}
        isVersionsLoading={isVersionsLoading}
        nowMs={nowMs}
      />

      <ProjectTimelineSection
        project={project}
        timeline={timeline}
        steps={steps}
        isLoading={isLoading}
        isVersionsLoading={isVersionsLoading}
        error={versionsQuery.error}
      />

      <ProjectVersionDownloadsChart analytics={analytics} />
    </div>
  );
}
