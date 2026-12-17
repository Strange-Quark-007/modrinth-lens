'use client';
import { cn } from 'cn';

import { MODRINTH_URL } from '@/constants/constants';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthOrganization } from '@/hooks/modrinth/useProjects';
import { getProjectTypeTags } from '@/lib/project-types';
import type { Project, ProjectResult, Version } from '@/types/modrinth';
import type { ProjectResultWithOrganization } from '@/types/types';

import { CardMetrics, CardMetricsSkeleton } from './card-metrics';
import { CardSummary, CardSummarySkeleton } from './card-summary';
import { CardTimeline, CardTimelineSkeleton } from './card-timeline';

interface ProjectCardProps {
  hit?: ProjectResult;
  project?: Project;
  earliestVersion?: Version;
  isBatchLoading?: boolean;
  isEarliestVersionLoading?: boolean;
  nowMs?: number;
  showAuthor?: boolean;
  dateDisplay?: 'updated' | 'published';
}

const CARD_STYLE =
  'grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 shadow-xs md:grid-cols-[minmax(0,8fr)_minmax(0,3fr)_minmax(0,2.5fr)] md:items-center md:gap-5';

export function ProjectCard({
  hit,
  project,
  earliestVersion,
  isBatchLoading = false,
  isEarliestVersionLoading = false,
  nowMs,
  showAuthor = true,
  dateDisplay = 'updated',
}: ProjectCardProps) {
  const projectType = hit?.project_type ?? project?.project_type ?? 'mod';
  const loaderTags = useModrinthLoaderTags();
  const hitOrganization = (hit as ProjectResultWithOrganization | undefined)?.organization;
  const organizationQuery = useModrinthOrganization(
    project?.organization ?? '',
    Boolean(project?.organization) && !hitOrganization
  );
  const organizationName = hitOrganization ?? organizationQuery.data?.name;
  const slug = hit?.slug ?? project?.slug ?? project?.id ?? '';
  const projectHref = `/project/${encodeURIComponent(slug)}`;
  const modrinthHref =
    (hit?.slug ?? project?.slug)
      ? `${MODRINTH_URL}/${projectType}/${encodeURIComponent(hit?.slug ?? project?.slug ?? '')}`
      : undefined;
  const gameVersions = project?.game_versions?.length ? project.game_versions : (hit?.versions ?? []);

  return (
    <div className={cn('group transition-all hover:border-foreground/25 hover:shadow-sm', CARD_STYLE)}>
      <CardSummary
        projectHref={projectHref}
        modrinthHref={modrinthHref}
        iconUrl={hit?.icon_url ?? project?.icon_url}
        title={hit?.title ?? project?.title ?? ''}
        description={hit?.description ?? project?.description ?? ''}
        author={organizationName ?? hit?.author}
        authorIsOrganization={Boolean(organizationName)}
        showAuthor={showAuthor}
        projectTypes={
          hit?.all_project_types?.length
            ? hit.all_project_types
            : project
              ? getProjectTypeTags(project, loaderTags.data ?? undefined)
              : [projectType]
        }
        status={project?.status}
        loaders={project?.loaders ?? []}
      />

      <CardTimeline
        project={project}
        earliestVersion={earliestVersion}
        isBatchLoading={isBatchLoading}
        isEarliestVersionLoading={isEarliestVersionLoading}
      />

      <CardMetrics
        downloads={hit?.downloads ?? project?.downloads ?? 0}
        followers={hit?.follows ?? project?.followers ?? 0}
        versionCount={project?.versions.length}
        gameVersions={gameVersions}
        updatedAt={hit?.date_modified ?? project?.updated}
        publishedAt={hit?.date_created ?? project?.published}
        dateDisplay={dateDisplay}
        nowMs={nowMs}
      />
    </div>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className={CARD_STYLE}>
      <CardSummarySkeleton />
      <CardTimelineSkeleton />
      <CardMetricsSkeleton />
    </div>
  );
}
