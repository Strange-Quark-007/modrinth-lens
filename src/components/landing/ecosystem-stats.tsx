'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useModrinthLatestReleaseSupport,
  useModrinthLifecycleCounts,
  useModrinthPublicationTracker,
  useModrinthRecentVersionSupport,
} from '@/hooks/useModrinth';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDurationMs, formatRelativeTime } from '@/lib/format';

import { EcosystemStat } from './ecosystem-stat';

export function EcosystemStats() {
  const { t } = useT();
  const publicationTracker = useModrinthPublicationTracker(50);
  const counts = useModrinthLifecycleCounts();
  const latestSupport = useModrinthLatestReleaseSupport();
  const versionSupport = useModrinthRecentVersionSupport('mod', 4);
  const { data: nowMs } = useQuery({
    queryKey: ['client-now'],
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });

  const isLoading = publicationTracker.isLoading || counts.isLoading || latestSupport.isLoading;
  const error = publicationTracker.error ?? counts.error ?? latestSupport.error;
  const updatedAt = Math.max(publicationTracker.dataUpdatedAt, counts.dataUpdatedAt, versionSupport.dataUpdatedAt);

  const weeklyDeltaLabel =
    counts.weeklyDelta !== null
      ? t('stats.weekly.delta', { delta: `${counts.weeklyDelta >= 0 ? '+' : ''}${counts.weeklyDelta}` })
      : t('stats.weekly.fallback');

  const sampleCount = publicationTracker.sampleSize || 100;

  const latestRelease = latestSupport.latestRelease;
  const latestReleasedLabel = latestRelease ? formatRelativeTime(latestRelease.date, nowMs) : '—';
  const latestCountsLabel =
    latestSupport.supportedCount !== null && counts.totalProjects !== null
      ? `${formatCompactNumber(latestSupport.supportedCount)} / ${formatCompactNumber(counts.totalProjects)}`
      : undefined;

  const stats = [
    {
      label: t('stats.latest.label', { version: latestRelease?.series ?? '—' }),
      value: latestSupport.supportedCount !== null ? formatCompactNumber(latestSupport.supportedCount) : '—',
      sublabel: t('stats.latest.sublabel', { time: latestReleasedLabel }),
      meta: latestCountsLabel,
      title: t('stats.latest.title', { version: latestRelease?.series ?? '—' }),
    },
    {
      label: t('stats.median.label'),
      value: formatDurationMs(publicationTracker.medianMs),
      sublabel:
        publicationTracker.p90Ms !== null
          ? t('stats.median.p90', { duration: formatDurationMs(publicationTracker.p90Ms) })
          : t('stats.median.sample', { count: sampleCount }),
      meta: publicationTracker.p90Ms !== null ? t('stats.median.sample', { count: sampleCount }) : undefined,
      title: t('stats.median.title', { count: sampleCount }),
    },
    {
      label: t('stats.weekly.label'),
      value: counts.newThisWeek !== null ? formatCompactNumber(counts.newThisWeek) : '—',
      sublabel: weeklyDeltaLabel,
      title: t('stats.weekly.title'),
    },
    {
      label: t('stats.updated30.label'),
      value: counts.updatedLast30 !== null ? formatCompactNumber(counts.updatedLast30) : '—',
      sublabel:
        counts.updatedLast30Percent !== null
          ? t('stats.updated30.sublabel', { percent: counts.updatedLast30Percent.toFixed(0) })
          : '—',
      title: t('stats.updated30.title'),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('stats.heading')}
        </Heading>
        {updatedAt > 0 && (
          <Text variant="small" muted className="font-mono text-sm">
            {t('stats.updated', {
              timestamp: new Date(updatedAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                timeZoneName: 'short',
              }),
            })}
          </Text>
        )}
      </div>

      {error ? (
        <Text variant="small" className="text-destructive">
          {t('stats.error', { message: error.message })}
        </Text>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <EcosystemStat
              key={stat.label}
              label={stat.label}
              value={stat.value}
              sublabel={stat.sublabel}
              meta={stat.meta}
              title={stat.title}
              isLoading={isLoading}
            />
          ))}
        </dl>
      )}

      {(versionSupport.isLoading || versionSupport.isAvailable) && (
        <div className="space-y-4 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
              {t('stats.versionSupport.heading')}
            </Heading>
            <Text variant="small" muted className="text-sm">
              {t('stats.versionSupport.subtitle')}
            </Text>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {versionSupport.isLoading && versionSupport.items.length === 0
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="rounded-lg border border-border bg-card p-4 shadow-xs">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="mt-2 h-7 w-16" />
                    <div className="mt-2 border-t border-border pt-2">
                      <Skeleton className="h-3.5 w-28" />
                    </div>
                  </div>
                ))
              : versionSupport.items.map((item, idx) => {
                  const isLatest = idx === 0;
                  const releasedTime = formatRelativeTime(item.release.date, nowMs);
                  const countsLabel =
                    item.supportedCount !== null && item.totalCount !== null
                      ? `${formatCompactNumber(item.supportedCount)} / ${formatCompactNumber(item.totalCount)}`
                      : undefined;

                  return (
                    <div
                      key={item.release.series}
                      className={cn(
                        'rounded-lg border bg-card p-4 shadow-xs',
                        isLatest ? 'border-primary/40 ring-1 ring-primary/15' : 'border-border'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Text as="dt" variant="inherit" className="font-mono text-sm font-medium text-foreground">
                          {item.release.series}
                        </Text>
                        {isLatest && (
                          <Text
                            as="span"
                            variant="inherit"
                            className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                          >
                            {t('stats.versionSupport.latestBadge')}
                          </Text>
                        )}
                      </div>
                      <Text as="dd" variant="inherit" className="mt-1.5 flex items-baseline gap-2">
                        {item.isLoading ? (
                          <Skeleton className="h-7 w-16" />
                        ) : (
                          <Text
                            as="span"
                            variant="inherit"
                            className="font-mono text-2xl font-semibold tabular-nums text-foreground"
                          >
                            {item.percent !== null ? `${item.percent.toFixed(0)}%` : '—'}
                          </Text>
                        )}
                      </Text>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
                        {item.isLoading ? (
                          <Skeleton className="h-3.5 w-28" />
                        ) : (
                          <>
                            <Text variant="small" muted className="text-xs leading-snug">
                              {t('stats.versionSupport.released', { time: releasedTime })}
                            </Text>
                            {countsLabel && (
                              <Text variant="small" muted className="shrink-0 font-mono text-xs leading-snug">
                                {countsLabel}
                              </Text>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
          </dl>
        </div>
      )}
    </section>
  );
}
