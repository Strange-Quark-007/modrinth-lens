import { cn } from 'cn';
import { useMemo } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { InsightCard } from '@/components/insights/insight-card';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthGlobalVersionSupport, useModrinthLatestGameVersion } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { formatFullNumber, formatPercent, formatPercentValue } from '@/lib/format';
import { computeAuthorVersionSupport } from '@/lib/version-support';
import type { Project } from '@/types/modrinth';
import type { ProjectTypeFilter, UserPortfolioStats } from '@/types/types';

const TOP_SHARE_COLORS = ['bg-emerald-500', 'bg-sky-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500'] as const;
const TOP_SHARE_BAR_CLASS = 'h-2 w-full rounded-full';
const BASELINE_TYPES: readonly string[] = ['mod', 'modpack', 'resourcepack', 'shader', 'plugin', 'datapack'];

interface UserStatsProps {
  projects: Project[];
  stats: UserPortfolioStats;
  isLoading: boolean;
}

export function UserStats({ projects, stats, isLoading }: UserStatsProps) {
  const { t, richT } = useT();
  const { latestRelease, isLoading: isVersionLoading, isError: isVersionError } = useModrinthLatestGameVersion();
  const loaderTags = useModrinthLoaderTags();

  const authorSupport = useMemo(() => {
    if (!latestRelease) {
      return null;
    }
    return computeAuthorVersionSupport(projects, latestRelease.series, loaderTags.data ?? undefined);
  }, [projects, latestRelease, loaderTags.data]);

  const uniformType = authorSupport?.uniformProjectType;
  const baselineType: Exclude<ProjectTypeFilter, 'all'> | null =
    uniformType && BASELINE_TYPES.includes(uniformType) ? (uniformType as Exclude<ProjectTypeFilter, 'all'>) : null;
  const globalVersionSupport = useModrinthGlobalVersionSupport(
    baselineType ?? 'mod',
    Boolean(baselineType && latestRelease)
  );

  const showVersionSupport = isVersionLoading || (!isVersionError && Boolean(latestRelease));
  const versionSupportLoading = isLoading || isVersionLoading;

  const typeLabel = (type: string): string =>
    BASELINE_TYPES.includes(type) ? t(`categories.${type}`) : getPlatformLabel(type);

  const baselineSublabel =
    baselineType && latestRelease && globalVersionSupport.isAvailable && globalVersionSupport.percent !== null
      ? t('user.stats.versionSupport.baseline', {
          percent: formatPercentValue(globalVersionSupport.percent),
          series: latestRelease.series,
          type: typeLabel(baselineType).toLowerCase(),
        })
      : undefined;

  const mixedBreakdown =
    authorSupport && authorSupport.totalCount > 0 && authorSupport.uniformProjectType === null ? (
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        {authorSupport.typeBreakdown.map((item, idx) => (
          <span key={item.type} className="inline-flex items-center gap-1 whitespace-nowrap">
            {idx > 0 && (
              <span aria-hidden="true" className="mr-0.5 font-extrabold text-muted-foreground">
                ·
              </span>
            )}
            <span>{typeLabel(item.type)}:</span>
            <span className="font-mono tabular-nums">
              {item.supportedCount}/{item.totalCount}
            </span>
          </span>
        ))}
      </span>
    ) : undefined;

  const otherDownloads = Math.max(
    0,
    stats.totalDownloads - stats.topProjects.reduce((sum, item) => sum + item.downloads, 0)
  );
  const otherSharePercent = stats.topSharePercent !== null ? Math.max(0, 100 - stats.topSharePercent) : 0;
  const hasOthers = otherDownloads > 0 && otherSharePercent > 0;
  const topProject = stats.topProjects[0];

  const topShareFooter = isLoading ? (
    <div className="space-y-2">
      <Skeleton className={TOP_SHARE_BAR_CLASS} />
      <Skeleton className="h-4 w-48" />
    </div>
  ) : stats.topProjects.length === 0 ? (
    <Text variant="small" muted className="text-xs leading-4">
      {t('user.stats.topShare.fallback')}
    </Text>
  ) : (
    <div className="space-y-2">
      <div className={cn(TOP_SHARE_BAR_CLASS, 'flex overflow-hidden bg-muted')}>
        {stats.topProjects.map((item, idx) => (
          <div
            key={item.id}
            style={{ width: `${Math.max(item.sharePercent, 1)}%` }}
            title={`${item.title}: ${t('user.stats.topShare.item', {
              share: formatPercentValue(item.sharePercent),
              downloads: formatFullNumber(item.downloads),
            })}`}
            className={cn('h-full transition-all', TOP_SHARE_COLORS[idx % TOP_SHARE_COLORS.length])}
          />
        ))}
        {hasOthers && (
          <div
            style={{ width: `${Math.max(otherSharePercent, 1)}%` }}
            title={`${t('label.others')}: ${t('user.stats.topShare.item', {
              share: formatPercentValue(otherSharePercent),
              downloads: formatFullNumber(otherDownloads),
            })}`}
            className="h-full bg-slate-400/50 transition-all dark:bg-slate-500/50"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-snug">
        {stats.topProjects.map((item, idx) => (
          <span key={item.id} className="inline-flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn('size-2 shrink-0 rounded-full', TOP_SHARE_COLORS[idx % TOP_SHARE_COLORS.length])}
            />
            <span className="max-w-28 truncate text-muted-foreground">{item.title}</span>
            <span className="shrink-0 font-mono tabular-nums text-foreground/90">
              {formatPercent(item.sharePercent)}
            </span>
          </span>
        ))}
        {hasOthers && (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-slate-400/70 dark:bg-slate-500/70" />
            <Text variant="small" muted>
              {t('label.others')}
            </Text>
            <span className="shrink-0 font-mono tabular-nums text-foreground/90">
              {formatPercent(otherSharePercent)}
            </span>
          </span>
        )}
      </div>
    </div>
  );

  return (
    <dl className={cn('grid gap-4', showVersionSupport ? 'sm:grid-cols-2' : 'grid-cols-1')}>
      {showVersionSupport && (
        <InsightCard
          label={t('user.stats.versionSupport.label')}
          value={
            authorSupport && authorSupport.totalCount > 0
              ? t('user.stats.versionSupport.value', {
                  supported: authorSupport.supportedCount,
                  total: authorSupport.totalCount,
                })
              : '—'
          }
          valueCaption={
            latestRelease && authorSupport && authorSupport.totalCount > 0
              ? t('user.stats.versionSupport.caption', { series: latestRelease.series })
              : undefined
          }
          sublabel={
            authorSupport && authorSupport.totalCount === 0
              ? t('user.stats.versionSupport.fallback')
              : (baselineSublabel ?? mixedBreakdown)
          }
          isLoading={versionSupportLoading}
        />
      )}

      <InsightCard
        label={t('user.stats.topShare.label')}
        value={topProject ? formatPercent(topProject.sharePercent) : '—'}
        valueCaption={topProject ? richT('user.stats.topShare.caption', { title: topProject.title }) : undefined}
        footer={topShareFooter}
        isLoading={isLoading}
      />
    </dl>
  );
}
