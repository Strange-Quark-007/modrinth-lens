'use client';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthLifecycleCounts, useModrinthPublicationTracker } from '@/hooks/modrinth/useLifecycle';
import { useModrinthLatestReleaseSupport } from '@/hooks/modrinth/useVersionSupport';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDurationMs, formatRelativeTime } from '@/lib/format';

export function OverviewStats() {
  const { t } = useT();
  const publicationTracker = useModrinthPublicationTracker(50);
  const counts = useModrinthLifecycleCounts();
  const latestSupport = useModrinthLatestReleaseSupport();
  const nowMs = useNowMs();

  const isLoading = publicationTracker.isLoading || counts.isLoading || latestSupport.isLoading;
  const error = publicationTracker.error ?? counts.error ?? latestSupport.error;
  const updatedAt = Math.max(publicationTracker.dataUpdatedAt, counts.dataUpdatedAt, latestSupport.dataUpdatedAt);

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
            <InsightCard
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
    </section>
  );
}
