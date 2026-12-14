'use client';

import { memo, type RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import {
  CHART_AXIS_TICK,
  CHART_LABEL_LIST_CLASS,
  CHART_TOOLTIP_CURSOR,
  ChartPanel,
} from '@/components/charts/chart-panel';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useT } from '@/i18n/utils';
import type { PublicationDelayBuckets } from '@/types/types';

import { BUCKET_META, type DistributionMetric } from './constants';

const HISTOGRAM_CONFIG = {
  count: {
    label: 'Projects',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

interface HistogramDatum {
  key: keyof PublicationDelayBuckets;
  bucket: string;
  count: number;
  summary: string;
  fill: string;
}

interface DistributionHeaderProps {
  activeSampleSize: number;
  requestedSampleSize: number;
  distributionMetric: DistributionMetric;
  onMetricChange: (metric: DistributionMetric) => void;
}

function DistributionHeader({
  activeSampleSize,
  requestedSampleSize,
  distributionMetric,
  onMetricChange,
}: DistributionHeaderProps) {
  const { t } = useT();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-0.5">
        <div className="text-sm font-medium text-foreground">{t('insights.publication.distributionHeading')}</div>
        <Text variant="small" muted className="font-mono text-xs">
          {t('insights.publication.measured', { count: activeSampleSize, total: requestedSampleSize })}
        </Text>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant={distributionMetric === 'submission' ? 'default' : 'outline'}
          onClick={() => onMetricChange('submission')}
          className="rounded-full px-3"
        >
          {t('insights.publication.toggleSubmission')}
        </Button>
        <Button
          type="button"
          size="xs"
          variant={distributionMetric === 'upload' ? 'default' : 'outline'}
          onClick={() => onMetricChange('upload')}
          className="rounded-full px-3"
        >
          {t('insights.publication.toggleUpload')}
        </Button>
      </div>
    </div>
  );
}

interface DistributionTooltipProps {
  selectedBucketRef: RefObject<keyof PublicationDelayBuckets | null>;
}

function DistributionTooltip({ selectedBucketRef }: DistributionTooltipProps) {
  const { t } = useT();

  return (
    <ChartTooltipContent
      hideLabel
      formatter={(value, _name, item) => {
        const count = Number(value);
        const payload = item.payload as HistogramDatum;
        const isSelected = selectedBucketRef.current === payload.key;

        return (
          <div className="space-y-1">
            <div className="flex w-full items-center justify-between gap-4 font-mono text-xs">
              <span className="font-sans text-muted-foreground">{payload.bucket}</span>
              <span className="font-semibold tabular-nums text-foreground">{count.toLocaleString('en-US')}</span>
            </div>
            {count > 0 && (
              <div className="text-[11px] text-muted-foreground">
                {isSelected ? t('insights.publication.tooltipClose') : t('insights.publication.tooltipInspect')}
              </div>
            )}
          </div>
        );
      }}
    />
  );
}

interface DistributionBarChartProps {
  data: HistogramDatum[];
  onSelectBucket: (bucket: keyof PublicationDelayBuckets) => void;
  selectedBucketRef: RefObject<keyof PublicationDelayBuckets | null>;
}

const DistributionBarChart = memo(function DistributionBarChart({
  data,
  onSelectBucket,
  selectedBucketRef,
}: DistributionBarChartProps) {
  const renderBarShape = useCallback((props: BarShapeProps) => {
    const payload = props.payload as Partial<HistogramDatum> | undefined;
    return <Rectangle {...props} data-bucket={payload?.key} fill={payload?.fill ?? props.fill} />;
  }, []);

  return (
    <BarChart
      data={data}
      margin={{ top: 20, right: 12, left: 12, bottom: 4 }}
      onClick={(state) => {
        const matched = data.find((d) => d.bucket === state?.activeLabel);
        if (matched?.key && matched.count) {
          onSelectBucket(matched.key);
        }
      }}
    >
      <CartesianGrid vertical={false} />
      <XAxis dataKey="bucket" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} />
      <YAxis hide />
      <ChartTooltip
        cursor={CHART_TOOLTIP_CURSOR}
        content={<DistributionTooltip selectedBucketRef={selectedBucketRef} />}
      />
      <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56} shape={renderBarShape}>
        <LabelList dataKey="summary" position="top" offset={6} className={CHART_LABEL_LIST_CLASS} />
      </Bar>
    </BarChart>
  );
});

interface PublicationDistributionChartProps {
  buckets: PublicationDelayBuckets;
  activeSampleSize: number;
  requestedSampleSize: number;
  distributionMetric: DistributionMetric;
  onMetricChange: (metric: DistributionMetric) => void;
  selectedBucket: keyof PublicationDelayBuckets | null;
  onSelectBucket: (bucket: keyof PublicationDelayBuckets) => void;
  isLoading: boolean;
}

export function PublicationDistributionChart({
  buckets,
  activeSampleSize,
  requestedSampleSize,
  distributionMetric,
  onMetricChange,
  selectedBucket,
  onSelectBucket,
  isLoading,
}: PublicationDistributionChartProps) {
  const { t } = useT();
  const selectedBucketRef = useRef<keyof PublicationDelayBuckets | null>(selectedBucket);

  useEffect(() => {
    selectedBucketRef.current = selectedBucket;
  }, [selectedBucket]);

  const histogramData = useMemo<HistogramDatum[]>(
    () =>
      BUCKET_META.map(({ key, fill, labelKey }) => {
        const count = buckets[key];
        const share = activeSampleSize > 0 ? Math.round((count / activeSampleSize) * 100) : 0;
        return {
          key,
          bucket: t(labelKey),
          count,
          summary: `${count} (${share}%)`,
          fill,
        };
      }),
    [buckets, activeSampleSize, t]
  );

  const header = (
    <DistributionHeader
      activeSampleSize={activeSampleSize}
      requestedSampleSize={requestedSampleSize}
      distributionMetric={distributionMetric}
      onMetricChange={onMetricChange}
    />
  );

  const footer =
    activeSampleSize > 0 ? (
      <Text variant="small" muted className="block text-xs">
        {t('insights.publication.bucketHint')}
      </Text>
    ) : undefined;

  return (
    <ChartPanel isLoading={isLoading} skeletonClassName="h-[220px] w-full rounded-md" header={header} footer={footer}>
      {activeSampleSize === 0 ? (
        <Text variant="small" muted className="block py-8 text-center text-xs">
          {t('insights.publication.empty')}
        </Text>
      ) : (
        <ChartContainer
          config={HISTOGRAM_CONFIG}
          data-selected-bucket={selectedBucket ?? ''}
          className="h-[220px] w-full cursor-pointer [&_.recharts-surface]:cursor-pointer [&_[data-bucket]]:transition-opacity [&_[data-bucket]]:duration-200 [&:not([data-selected-bucket=''])_[data-bucket]]:opacity-35 [&[data-selected-bucket='ninetyTo180d']_[data-bucket='ninetyTo180d']]:opacity-100 [&[data-selected-bucket='oneTo7d']_[data-bucket='oneTo7d']]:opacity-100 [&[data-selected-bucket='over180d']_[data-bucket='over180d']]:opacity-100 [&[data-selected-bucket='sevenTo30d']_[data-bucket='sevenTo30d']]:opacity-100 [&[data-selected-bucket='thirtyTo90d']_[data-bucket='thirtyTo90d']]:opacity-100 [&[data-selected-bucket='under1d']_[data-bucket='under1d']]:opacity-100"
        >
          <DistributionBarChart
            data={histogramData}
            onSelectBucket={onSelectBucket}
            selectedBucketRef={selectedBucketRef}
          />
        </ChartContainer>
      )}
    </ChartPanel>
  );
}
