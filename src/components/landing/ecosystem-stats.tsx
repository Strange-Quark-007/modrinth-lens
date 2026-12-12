'use client';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthLifecycleCounts, useModrinthPublicationTracker } from '@/hooks/useModrinth';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDurationMs } from '@/lib/format';

import { EcosystemStat } from './ecosystem-stat';

export function EcosystemStats() {
  const { t } = useT();
  const publicationTracker = useModrinthPublicationTracker(50);
  const counts = useModrinthLifecycleCounts();

  const isLoading = publicationTracker.isLoading || counts.isLoading;
  const error = publicationTracker.error ?? counts.error;
  const updatedAt = Math.max(publicationTracker.dataUpdatedAt, counts.dataUpdatedAt);

  const weeklyDeltaLabel =
    counts.weeklyDelta !== null
      ? t('stats.weekly.delta', { delta: `${counts.weeklyDelta >= 0 ? '+' : ''}${counts.weeklyDelta}` })
      : t('stats.weekly.fallback');

  const sampleCount = publicationTracker.sampleSize || 100;

  const stats = [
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
      label: t('stats.inactive.label'),
      value: counts.inactivePercent !== null ? `${counts.inactivePercent.toFixed(1)}%` : '—',
      sublabel:
        counts.inactiveOneYear !== null
          ? t('stats.inactive.sublabel', { count: formatCompactNumber(counts.inactiveOneYear) })
          : t('stats.inactive.fallback'),
      title: t('stats.inactive.title'),
    },
    {
      label: t('stats.total.label'),
      value: counts.totalProjects !== null ? formatCompactNumber(counts.totalProjects) : '—',
      sublabel:
        counts.newThisMonth !== null
          ? t('stats.total.sublabel', { count: formatCompactNumber(counts.newThisMonth) })
          : t('stats.total.fallback'),
      title: t('stats.total.title'),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('stats.heading')}
        </Heading>
        {updatedAt > 0 && (
          <Text variant="small" muted className="font-mono text-xs">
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
    </section>
  );
}
