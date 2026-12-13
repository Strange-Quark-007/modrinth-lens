'use client';

import { MODRINTH_URL } from '@/constants/constants';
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
  const slug = hit?.slug ?? project?.slug ?? project?.id ?? '';
  const modrinthUrl = `${MODRINTH_URL}/${projectType}/${slug}`;
  const gameVersions = project?.game_versions?.length ? project.game_versions : (hit?.versions ?? []);

  return (
    <div className="group grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 shadow-xs transition-all hover:border-foreground/25 hover:shadow-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-5">
      <CardSummary
        modrinthUrl={modrinthUrl}
        iconUrl={hit?.icon_url ?? project?.icon_url}
        title={hit?.title ?? project?.title ?? ''}
        description={hit?.description ?? project?.description ?? ''}
        author={hit?.author}
        showAuthor={showAuthor}
        projectTypes={hit?.all_project_types?.length ? hit.all_project_types : [projectType]}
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
