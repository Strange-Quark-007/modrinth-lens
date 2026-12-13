import { cn } from 'cn';

import { EcosystemStat } from '@/components/landing/ecosystem-stat';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserPortfolioStats } from '@/hooks/useModrinth';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDurationMs } from '@/lib/format';

const TOP_SHARE_COLORS = ['bg-emerald-500', 'bg-sky-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500'] as const;

interface UserStatsProps {
  stats: UserPortfolioStats;
  isLoading: boolean;
}

export function UserStats({ stats, isLoading }: UserStatsProps) {
  const { t } = useT();

  const medianPubDelaySublabel =
    stats.minPubDelayMs !== null && stats.maxPubDelayMs !== null
      ? t('user.stats.pubDelay.range', {
          min: formatDurationMs(stats.minPubDelayMs),
          max: formatDurationMs(stats.maxPubDelayMs),
        })
      : t('user.stats.pubDelay.fallback');

  const medianPubDelayMeta =
    stats.pubDelaySampleSize > 0 ? t('user.stats.pubDelay.measured', { count: stats.pubDelaySampleSize }) : undefined;

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <EcosystemStat
        label={t('user.stats.pubDelay.label')}
        value={formatDurationMs(stats.medianPubDelayMs)}
        sublabel={medianPubDelaySublabel}
        meta={medianPubDelayMeta}
        isLoading={isLoading}
      />

      <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
        <Text as="dt" variant="inherit" className="text-sm font-medium text-muted-foreground">
          {t('user.stats.topShare.label')}
        </Text>
        <Text as="dd" variant="inherit" className="mt-1.5 flex items-baseline gap-2">
          {isLoading ? (
            <Skeleton className="h-7 w-20" />
          ) : stats.topProjects[0] ? (
            <>
              <Text
                as="span"
                variant="inherit"
                className="font-mono text-2xl font-semibold tabular-nums text-foreground"
              >
                {stats.topProjects[0].sharePercent.toFixed(0)}%
              </Text>
              <Text variant="small" muted className="truncate text-xs">
                {`${t('user.stats.topShare.caption')} `}
                <span className="font-bold">{stats.topProjects[0].title}</span>
              </Text>
            </>
          ) : (
            <Text as="span" variant="inherit" className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              —
            </Text>
          )}
        </Text>
        <div className="mt-2 space-y-2 border-t border-border pt-2">
          {isLoading ? (
            <Skeleton className="h-3.5 w-32" />
          ) : stats.topProjects.length === 0 ? (
            <Text variant="small" muted className="text-xs leading-snug">
              {t('user.stats.topShare.fallback')}
            </Text>
          ) : (
            <>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                {stats.topProjects.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{ width: `${Math.max(item.sharePercent, 1)}%` }}
                    title={`${item.title}: ${t('user.stats.topShare.item', {
                      share: item.sharePercent.toFixed(0),
                      downloads: formatCompactNumber(item.downloads),
                    })}`}
                    className={cn('h-full transition-all', TOP_SHARE_COLORS[idx % TOP_SHARE_COLORS.length])}
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-snug">
                {stats.topProjects.map((item, idx) => (
                  <Text key={item.id} as="span" variant="inherit" className="inline-flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn('size-2 shrink-0 rounded-full', TOP_SHARE_COLORS[idx % TOP_SHARE_COLORS.length])}
                    />
                    <Text as="span" variant="inherit" className="max-w-28 truncate text-muted-foreground">
                      {item.title}
                    </Text>
                    <Text as="span" variant="inherit" className="shrink-0 font-mono tabular-nums text-foreground/90">
                      {item.sharePercent.toFixed(0)}%
                    </Text>
                  </Text>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </dl>
  );
}
