import { InsightCard } from '@/components/insights/insight-card';
import type { ProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { useT } from '@/i18n/utils';
import { formatDate, formatRelativeTime } from '@/lib/format';
import type { Project } from '@/types/modrinth';

import type { ProjectVersionAnalytics } from './project-analytics';
import { ProjectPublicationCard } from './project-publication-card';

interface ProjectStatsCardsProps {
  project?: Project | null;
  analytics: ProjectVersionAnalytics;
  latestGameVersion: string | null;
  timeline: ProjectTimeline | null;
  isLoading: boolean;
  isVersionsLoading: boolean;
  nowMs: number | undefined;
}

export function ProjectStatsCards({
  project,
  analytics,
  latestGameVersion,
  timeline,
  isLoading,
  isVersionsLoading,
  nowMs,
}: ProjectStatsCardsProps) {
  const { t } = useT();
  const topVersion = analytics.mostDownloadedVersion;

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      <InsightCard
        label={t('project.stats.versions.label')}
        value={<NumberTooltip value={project?.versions.length ?? analytics.totalVersions} />}
        sublabel={t('project.stats.versions.sublabel', {
          releases: analytics.releaseCount,
          betas: analytics.betaCount + analytics.alphaCount,
        })}
        isLoading={isLoading || isVersionsLoading}
      />
      <InsightCard
        label={t('project.stats.topVersion.label')}
        value={topVersion ? <NumberTooltip value={topVersion.downloads} /> : '—'}
        valueCaption={topVersion ? t('project.stats.topVersion.downloads') : undefined}
        sublabel={topVersion ? topVersion.versionNumber : '—'}
        meta={topVersion?.mcSummary ?? undefined}
        isLoading={isLoading || isVersionsLoading}
      />
      <InsightCard
        label={t('project.stats.mcSupport.label')}
        value={latestGameVersion ?? '—'}
        sublabel={t('project.stats.mcSupport.sublabel', { count: project?.game_versions.length ?? 0 })}
        isLoading={isLoading}
      />
      <ProjectPublicationCard timeline={timeline} isLoading={isLoading || isVersionsLoading} />
      <InsightCard
        label={t('project.stats.updated.label')}
        value={project?.updated ? formatRelativeTime(project.updated, nowMs) : '—'}
        sublabel={project?.updated ? formatDate(project.updated) : '—'}
        isLoading={isLoading}
      />
    </dl>
  );
}
