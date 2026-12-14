'use client';

import Link from 'next/link';

import { InsightCard } from '@/components/insights/insight-card';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { PublicationTrackerItem } from '@/types/types';

interface PublicationSummaryCardsProps {
  medianMs: number | null;
  submissionMedianMs: number | null;
  p90Ms: number | null;
  minMs: number | null;
  maxMs: number | null;
  minItem: PublicationTrackerItem | null;
  maxItem: PublicationTrackerItem | null;
  sampleSize: number;
  submissionSampleSize: number;
  requestedSampleSize: number;
  isLoading: boolean;
}

export function PublicationSummaryCards({
  medianMs,
  submissionMedianMs,
  p90Ms,
  minMs,
  maxMs,
  minItem,
  maxItem,
  sampleSize,
  submissionSampleSize,
  requestedSampleSize,
  isLoading,
}: PublicationSummaryCardsProps) {
  const { t } = useT();

  const rangeValue =
    minItem && maxItem ? (
      <span className="inline-flex items-baseline gap-1.5">
        <Link
          href={`/project/${encodeURIComponent(minItem.hit.slug || minItem.hit.project_id)}`}
          title={minItem.hit.title}
          className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
          {formatDurationMs(minMs, true)}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">
          -
        </span>
        <Link
          href={`/project/${encodeURIComponent(maxItem.hit.slug || maxItem.hit.project_id)}`}
          title={maxItem.hit.title}
          className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
          {formatDurationMs(maxMs, true)}
        </Link>
      </span>
    ) : (
      '—'
    );

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <InsightCard
        label={t('stats.median.label')}
        value={formatDurationMs(medianMs)}
        sublabel={t('insights.publication.measured', { count: sampleSize, total: requestedSampleSize })}
        isLoading={isLoading}
      />
      <InsightCard
        label={t('insights.publication.submissionMedianLabel')}
        value={formatDurationMs(submissionMedianMs)}
        sublabel={t('insights.publication.measured', { count: submissionSampleSize, total: requestedSampleSize })}
        isLoading={isLoading}
      />
      <InsightCard
        label={t('insights.publication.p90Label')}
        value={formatDurationMs(p90Ms)}
        sublabel={t('insights.publication.p90Sublabel')}
        isLoading={isLoading}
      />
      <InsightCard
        label={t('insights.publication.rangeLabel')}
        value={rangeValue}
        sublabel={t('insights.publication.rangeSublabel')}
        isLoading={isLoading}
      />
    </dl>
  );
}
