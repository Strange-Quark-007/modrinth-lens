import { cn } from 'cn';
import { useMemo } from 'react';

import { InsightCard } from '@/components/insights/insight-card';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthGlobalVersionSupport, useModrinthLatestGameVersion } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { formatFullNumber } from '@/lib/format';
import { computeAuthorVersionSupport } from '@/lib/version-support';
import type { Project } from '@/types/modrinth';
import type { UserPortfolioStats } from '@/types/types';

const TOP_SHARE_COLORS = ['bg-emerald-500', 'bg-sky-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500'] as const;
const TOP_SHARE_BAR_CLASS = 'h-2 w-full rounded-full';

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

  const shouldShowModBaseline = Boolean(
    authorSupport && authorSupport.totalCount > 0 && authorSupport.uniformProjectType === 'mod'
  );
  const globalModSupport = useModrinthGlobalVersionSupport('mod', shouldShowModBaseline);

  const showVersionSupport = isVersionLoading || (!isVersionError && Boolean(latestRelease));
  const versionSupportLoading = isLoading || isVersionLoading;

  const baselineSublabel =
    shouldShowModBaseline && latestRelease && globalModSupport.isAvailable && globalModSupport.percent !== null
      ? t('user.stats.versionSupport.baseline', {
          percent: globalModSupport.percent.toFixed(0),
          series: latestRelease.series,
        })
      : undefined;

  const otherDownloads = Math.max(
    0,
    stats.totalDownloads - stats.topProjects.reduce((sum, item) => sum + item.downloads, 0)
  );
  const otherSharePercent = stats.topSharePercent !== null ? Math.max(0, 100 - stats.topSharePercent) : 0;
  const hasOthers = otherDownloads > 0 && otherSharePercent > 0;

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
            authorSupport && authorSupport.totalCount === 0 ? t('user.stats.versionSupport.fallback') : baselineSublabel
          }
          isLoading={versionSupportLoading}
        />
      )}

      <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
        <dt className="text-base font-medium text-muted-foreground">{t('user.stats.topShare.label')}</dt>
        <dd className="mt-1.5 flex items-baseline gap-2">
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : stats.topProjects[0] ? (
            <>
              <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                {stats.topProjects[0].sharePercent.toFixed(0)}%
              </span>
              <Text variant="small" muted className="truncate text-sm">
                {richT('user.stats.topShare.caption', { title: stats.topProjects[0].title })}
              </Text>
            </>
          ) : (
            <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">—</span>
          )}
        </dd>
        <div className="mt-2 space-y-2 border-t border-border pt-2">
          {isLoading ? (
            <>
              <Skeleton className={TOP_SHARE_BAR_CLASS} />
              <Skeleton className="h-4 w-48" />
            </>
          ) : stats.topProjects.length === 0 ? (
            <Text variant="small" muted className="text-xs leading-snug">
              {t('user.stats.topShare.fallback')}
            </Text>
          ) : (
            <>
              <div className={cn(TOP_SHARE_BAR_CLASS, 'flex overflow-hidden bg-muted')}>
                {stats.topProjects.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{ width: `${Math.max(item.sharePercent, 1)}%` }}
                    title={`${item.title}: ${t('user.stats.topShare.item', {
                      share: item.sharePercent.toFixed(0),
                      downloads: formatFullNumber(item.downloads),
                    })}`}
                    className={cn('h-full transition-all', TOP_SHARE_COLORS[idx % TOP_SHARE_COLORS.length])}
                  />
                ))}
                {hasOthers && (
                  <div
                    style={{ width: `${Math.max(otherSharePercent, 1)}%` }}
                    title={`${t('label.others')}: ${t('user.stats.topShare.item', {
                      share: otherSharePercent.toFixed(0),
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
                      {item.sharePercent.toFixed(0)}%
                    </span>
                  </span>
                ))}
                {hasOthers && (
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full bg-slate-400/70 dark:bg-slate-500/70"
                    />
                    <Text variant="small" muted>
                      {t('label.others')}
                    </Text>
                    <span className="shrink-0 font-mono tabular-nums text-foreground/90">
                      {otherSharePercent.toFixed(0)}%
                    </span>
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </dl>
  );
}
