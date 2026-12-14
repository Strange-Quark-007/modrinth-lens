'use client';

import { useState } from 'react';
import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { MODRINTH_URL } from '@/constants/constants';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useModrinthPublicationTracker } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

const TYPE_OPTIONS: ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];
const SAMPLE_SIZES = [50, 100] as const;
type DistributionMetric = 'upload' | 'submission';

const BUCKET_META = [
  { key: 'under1d', fill: '#10b981', labelKey: 'insights.publication.bucket.under1d' },
  { key: 'oneTo7d', fill: '#0ea5e9', labelKey: 'insights.publication.bucket.oneTo7d' },
  { key: 'sevenTo30d', fill: '#8b5cf6', labelKey: 'insights.publication.bucket.sevenTo30d' },
  { key: 'thirtyTo90d', fill: '#f59e0b', labelKey: 'insights.publication.bucket.thirtyTo90d' },
  { key: 'ninetyTo180d', fill: '#f97316', labelKey: 'insights.publication.bucket.ninetyTo180d' },
  { key: 'over180d', fill: '#f43f5e', labelKey: 'insights.publication.bucket.over180d' },
] as const;

const HISTOGRAM_CONFIG = {
  count: {
    label: 'Projects',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

export function PublicationTimesSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [sampleSize, setSampleSize] = useState<number>(50);
  const [distributionMetric, setDistributionMetric] = useState<DistributionMetric>('upload');

  const tracker = useModrinthPublicationTracker(sampleSize, selectedType);
  const sampleOptions = SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('insights.publication.sampleOption', { count: value }),
  }));

  const typeLabel =
    selectedType === 'all' ? t('insights.publication.typeAll') : t(`categories.${selectedType}`).toLowerCase();

  const rangeValue =
    tracker.minItem && tracker.maxItem ? (
      <span className="inline-flex items-baseline gap-1.5">
        <a
          href={`${MODRINTH_URL}/${tracker.minItem.hit.project_type}/${tracker.minItem.hit.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          title={tracker.minItem.hit.title}
          className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
          {formatDurationMs(tracker.minMs, true)}
        </a>
        <span aria-hidden="true" className="text-muted-foreground">
          –
        </span>
        <a
          href={`${MODRINTH_URL}/${tracker.maxItem.hit.project_type}/${tracker.maxItem.hit.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          title={tracker.maxItem.hit.title}
          className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
          {formatDurationMs(tracker.maxMs, true)}
        </a>
      </span>
    ) : (
      '—'
    );

  const activeBuckets = distributionMetric === 'upload' ? tracker.buckets : tracker.submissionBuckets;
  const activeSampleSize = distributionMetric === 'upload' ? tracker.sampleSize : tracker.submissionSampleSize;

  const histogramData = BUCKET_META.map(({ key, fill, labelKey }) => {
    const count = activeBuckets[key];
    const share = activeSampleSize > 0 ? Math.round((count / activeSampleSize) * 100) : 0;
    return {
      bucket: t(labelKey),
      count,
      summary: `${count} (${share}%)`,
      fill,
    };
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.publication.heading')}
        </Heading>
        <Text variant="small" muted className="text-sm">
          {t('insights.publication.subtitle', { count: sampleSize, type: typeLabel })}
        </Text>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {TYPE_OPTIONS.map((type) => {
            const isActive = selectedType === type;
            return (
              <Button
                key={type}
                type="button"
                variant={isActive ? 'default' : 'outline'}
                size="xs"
                onClick={() => setSelectedType(type)}
                className="rounded-full px-3"
              >
                {t(`categories.${type}`)}
              </Button>
            );
          })}
        </div>

        <Select
          modal={false}
          value={String(sampleSize)}
          items={sampleOptions}
          onValueChange={(value) => {
            if (value) {
              setSampleSize(Number(value));
            }
          }}
        >
          <SelectTrigger aria-label={t('insights.publication.sampleAria')} className="w-full sm:w-44">
            <span className="text-muted-foreground">{t('insights.publication.samplePrefix')}</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {sampleOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {tracker.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.publication.error', { message: tracker.error.message })}
        </Text>
      ) : (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <InsightCard
              label={t('stats.median.label')}
              value={formatDurationMs(tracker.medianMs)}
              sublabel={t('insights.publication.measured', { count: tracker.sampleSize, total: sampleSize })}
              isLoading={tracker.isLoading}
            />
            <InsightCard
              label={t('insights.publication.submissionMedianLabel')}
              value={formatDurationMs(tracker.submissionMedianMs)}
              sublabel={t('insights.publication.measured', { count: tracker.submissionSampleSize, total: sampleSize })}
              isLoading={tracker.isLoading}
            />
            <InsightCard
              label={t('insights.publication.p90Label')}
              value={formatDurationMs(tracker.p90Ms)}
              sublabel={t('insights.publication.p90Sublabel')}
              isLoading={tracker.isLoading}
            />
            <InsightCard
              label={t('insights.publication.rangeLabel')}
              value={rangeValue}
              sublabel={t('insights.publication.rangeSublabel')}
              isLoading={tracker.isLoading}
            />
          </dl>

          <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-foreground">
                  {t('insights.publication.distributionHeading')}
                </div>
                <Text variant="small" muted className="font-mono text-xs">
                  {t('insights.publication.measured', { count: activeSampleSize, total: sampleSize })}
                </Text>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant={distributionMetric === 'upload' ? 'default' : 'outline'}
                  onClick={() => setDistributionMetric('upload')}
                  className="rounded-full px-3"
                >
                  {t('insights.publication.toggleUpload')}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={distributionMetric === 'submission' ? 'default' : 'outline'}
                  onClick={() => setDistributionMetric('submission')}
                  className="rounded-full px-3"
                >
                  {t('insights.publication.toggleSubmission')}
                </Button>
              </div>
            </div>

            {tracker.isLoading ? (
              <Skeleton className="h-[220px] w-full rounded-md" />
            ) : activeSampleSize === 0 ? (
              <Text variant="small" muted className="block py-8 text-center text-xs">
                {t('insights.publication.empty')}
              </Text>
            ) : (
              <ChartContainer config={HISTOGRAM_CONFIG} className="h-[220px] w-full">
                <BarChart data={histogramData} margin={{ top: 20, right: 12, left: 12, bottom: 4 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="bucket" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                  <YAxis hide />
                  <ChartTooltip
                    cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, _name, item) => (
                          <div className="flex w-full items-center justify-between gap-4 font-mono text-xs">
                            <span className="font-sans text-muted-foreground">{item.payload.bucket}</span>
                            <span className="font-semibold tabular-nums text-foreground">
                              {Number(value).toLocaleString('en-US')}
                            </span>
                          </div>
                        )}
                      />
                    }
                  />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={56}
                    shape={(props: BarShapeProps) => (
                      <Rectangle
                        {...props}
                        fill={(props.payload as { fill?: string } | undefined)?.fill ?? props.fill}
                      />
                    )}
                  >
                    <LabelList
                      dataKey="summary"
                      position="top"
                      offset={6}
                      className="fill-muted-foreground font-mono text-xs"
                    />
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </div>
        </>
      )}
    </section>
  );
}
