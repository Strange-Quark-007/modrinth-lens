'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { getProjectTypeTags } from '@/lib/project-types';
import type { Project, ProjectResult, Version } from '@/types/modrinth';

import { CardMetrics } from './card-metrics';
import { CardSummary } from './card-summary';
import { CardTimeline } from './card-timeline';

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
  const slug = hit?.slug ?? project?.slug ?? project?.id ?? '';
  const projectHref = `/project/${encodeURIComponent(slug)}`;
  const gameVersions = project?.game_versions?.length ? project.game_versions : (hit?.versions ?? []);

  return (
    <div className="group grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 shadow-xs transition-all hover:border-foreground/25 hover:shadow-sm md:grid-cols-[minmax(0,8fr)_minmax(0,3fr)_minmax(0,2fr)] md:items-center md:gap-5">
      <CardSummary
        projectHref={projectHref}
        iconUrl={hit?.icon_url ?? project?.icon_url}
        title={hit?.title ?? project?.title ?? ''}
        description={hit?.description ?? project?.description ?? ''}
        author={hit?.author}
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
    <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 shadow-xs md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-5">
      <div className="flex min-w-0 items-start gap-3.5">
        <Skeleton className="size-16 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-6 w-44" />
          <div className="h-10 space-y-1.5 py-0.5">
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-3/4 max-w-xs" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-6 w-14 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>

      <div className="space-y-1.5 md:justify-self-end">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}
