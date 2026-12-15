'use client';

import { notFound, useParams } from 'next/navigation';
import { useMemo } from 'react';

import { calculateProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { Text } from '@/components/typography/text';
import {
  useModrinthProject,
  useModrinthProjectMembers,
  useModrinthProjectVersions,
} from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { ApiError } from '@/lib/api-client';
import { getLatestGameVersion } from '@/lib/version-support';

import { computeProjectVersionAnalytics } from './project-analytics';
import { ProjectBuildDownloadsChart } from './project-build-downloads-chart';
import { ProjectHeader } from './project-header';
import { ProjectMcVersionDownloadsChart } from './project-mc-version-downloads-chart';
import { ProjectReleaseLagSection } from './project-release-lag-section';
import { ProjectStatsCards } from './project-stats-cards';

interface ProjectRouteParams extends Record<string, string | string[]> {
  slug: string;
}

export function ProjectPage() {
  const params = useParams<ProjectRouteParams>();
  const slug = params.slug ? decodeURIComponent(params.slug) : '';
  const { t } = useT();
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

  const isLoading = projectQuery.isLoading;
  const isVersionsLoading = versionsQuery.isLoading;
  const latestGameVersion = project ? getLatestGameVersion(project.game_versions) : null;

  if (projectQuery.error instanceof ApiError && projectQuery.error.status === 404) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
      {projectQuery.error && (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"
        >
          {t('project.error', { message: projectQuery.error.message })}
        </Text>
      )}

      {versionsQuery.error && (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"
        >
          {t('timeline.error', { message: versionsQuery.error.message })}
        </Text>
      )}

      <ProjectHeader slug={slug} project={project} members={membersQuery.data} isLoading={isLoading} />

      <ProjectStatsCards
        project={project}
        analytics={analytics}
        latestGameVersion={latestGameVersion}
        timeline={timeline}
        isLoading={isLoading}
        isVersionsLoading={isVersionsLoading}
        nowMs={nowMs}
      />

      <ProjectReleaseLagSection
        project={project}
        versions={versionsQuery.data ?? []}
        isLoading={isLoading || isVersionsLoading}
      />

      <ProjectBuildDownloadsChart analytics={analytics} isLoading={isVersionsLoading} nowMs={nowMs} />

      <ProjectMcVersionDownloadsChart analytics={analytics} isLoading={isVersionsLoading} />
    </div>
  );
}
