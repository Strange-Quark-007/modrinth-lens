'use client';

import type { ReactNode } from 'react';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { useModrinthPublicationTracker } from '@/hooks/modrinth/useLivePublicationTracker';
import { useModrinthOverviewCounts } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthLatestReleaseSupport } from '@/hooks/modrinth/useVersionSupport';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import {
  formatCompactNumber,
  formatDurationMs,
  formatPercentValue,
  formatRelativeTime,
  formatTimestamp,
} from '@/lib/format';

interface OverviewStatItem {
  id: string;
  label: string;
  value: ReactNode;
  sublabel: ReactNode;
  meta?: ReactNode;
}

export function OverviewStats() {
  const { t, richT } = useT();
  const publicationTracker = useModrinthPublicationTracker(50);
  const counts = useModrinthOverviewCounts();
  const latestSupport = useModrinthLatestReleaseSupport();
  const nowMs = useNowMs();

  const isLoading = publicationTracker.isLoading || counts.isLoading || latestSupport.isLoading;
  const error = publicationTracker.error ?? counts.error ?? latestSupport.error;
  const updatedAt = Math.max(publicationTracker.dataUpdatedAt, counts.dataUpdatedAt, latestSupport.dataUpdatedAt);

  const latestRelease = latestSupport.latestRelease;
  const latestVersion = latestRelease?.series ?? '—';
  const latestReleasedLabel = latestRelease ? formatRelativeTime(latestRelease.date, nowMs) : '—';
  const hasLatestCounts = latestSupport.supportedCount !== null && counts.activeOneYear !== null;
  const latestCountsLabel = hasLatestCounts
    ? richT('stats.latest.meta', {
        total: formatCompactNumber(counts.activeOneYear),
        n: (chunk) => <NumberTooltip value={counts.activeOneYear ?? 0}>{chunk}</NumberTooltip>,
      })
    : undefined;

  const sampleCount = publicationTracker.sampleSize || 100;
  const hasP90 = publicationTracker.p90Ms !== null;
  const medianSublabel = hasP90
    ? t('stats.median.p90', { duration: formatDurationMs(publicationTracker.p90Ms) })
    : t('label.newestCount', { count: sampleCount });
  const medianMeta = hasP90 ? t('label.newestCount', { count: sampleCount }) : undefined;

  let weeklyDeltaLabel = t('stats.weekly.fallback');
  if (counts.weeklyDelta !== null) {
    const sign = counts.weeklyDelta >= 0 ? '+' : '';
    weeklyDeltaLabel = t('stats.weekly.delta', { delta: `${sign}${counts.weeklyDelta}` });
  }

  const updated30Sublabel =
    counts.updatedLast30Percent !== null && counts.activeOneYear !== null
      ? richT('stats.updated30.sublabel', {
          percent: formatPercentValue(counts.updatedLast30Percent),
          total: formatCompactNumber(counts.activeOneYear),
          n: (chunk) => <NumberTooltip value={counts.activeOneYear ?? 0}>{chunk}</NumberTooltip>,
        })
      : '—';

  const stats: OverviewStatItem[] = [
    {
      id: 'latest-support',
      label: t('stats.latest.label', { version: latestVersion }),
      value: <NumberTooltip value={latestSupport.supportedCount} />,
      sublabel: t('label.released', { time: latestReleasedLabel }),
      meta: latestCountsLabel,
    },
    {
      id: 'median-approval',
      label: t('label.medianUploadToApproval'),
      value: formatDurationMs(publicationTracker.medianMs),
      sublabel: medianSublabel,
      meta: medianMeta,
    },
    {
      id: 'created-weekly',
      label: t('stats.weekly.label'),
      value: <NumberTooltip value={counts.newThisWeek} />,
      sublabel: weeklyDeltaLabel,
      meta:
        counts.newPrevWeek !== null
          ? richT('stats.weekly.meta', {
              count: formatCompactNumber(counts.newPrevWeek),
              n: (chunk) => <NumberTooltip value={counts.newPrevWeek ?? 0}>{chunk}</NumberTooltip>,
            })
          : undefined,
    },
    {
      id: 'updated-30d',
      label: t('stats.updated30.label'),
      value: <NumberTooltip value={counts.updatedLast30} />,
      sublabel: updated30Sublabel,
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
            {t('stats.updated', { timestamp: formatTimestamp(updatedAt) })}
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
              key={stat.id}
              label={stat.label}
              value={stat.value}
              sublabel={stat.sublabel}
              meta={stat.meta}
              isLoading={isLoading}
            />
          ))}
        </dl>
      )}
    </section>
  );
}
