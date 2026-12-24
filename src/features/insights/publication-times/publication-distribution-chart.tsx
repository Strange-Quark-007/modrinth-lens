'use client';

import { cn } from 'cn';
import { Info } from 'lucide-react';
import { type ComponentProps, memo, useCallback, useMemo } from 'react';
import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import {
  CHART_AXIS_TICK,
  CHART_LABEL_LIST_CLASS,
  CHART_TOOLTIP_CURSOR,
  ChartPanel,
} from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip, type ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatFullNumber } from '@/lib/format';
import type { ProjectTypeFilter, PublicationDelayBuckets } from '@/types/types';

import { BucketTypeMatrixTable, type ChartViewMode } from '../shared/bucket-type-matrix-table';

import { BUCKET_META } from './constants';

const CHART_HEIGHT_CLASS = 'h-[240px] w-full';

const HISTOGRAM_CONFIG = {
  count: {
    label: 'Projects',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

/** Project counts per delay bucket, broken down by project type. */
export type BucketTypeCounts = Record<keyof PublicationDelayBuckets, Record<string, number>>;

interface HistogramDatum {
  key: keyof PublicationDelayBuckets;
  bucket: string;
  count: number;
  summary: string;
  fill: string;
  typeCounts: Array<{ type: string; count: number }>;
}

function DistributionHeader() {
  const { t } = useT();

  return (
    <div className="max-w-2xl space-y-0.5">
      <div className="text-lg font-medium text-foreground">{t('insights.publication.distributionHeading')}</div>
      <Text variant="small" muted className="block text-sm leading-relaxed">
        {t('insights.publication.distributionNote')}
      </Text>
    </div>
  );
}

interface DistributionTooltipProps extends ComponentProps<typeof ChartTooltipContent> {
  selectedBucket: keyof PublicationDelayBuckets | null;
}

function DistributionTooltip({ active, payload, selectedBucket }: DistributionTooltipProps) {
  const { t } = useT();

  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0];
  const datum = item?.payload as HistogramDatum | undefined;
  if (!item || !datum) {
    return null;
  }

  const count = Number(item.value);
  const isSelected = selectedBucket === datum.key;

  return (
    <ChartTooltipCard title={datum.bucket}>
      <ChartTooltipRow label={t('chart.projects')} value={formatFullNumber(count)} numeric />
      {datum.typeCounts.length > 1 && (
        <>
          <div className="my-0.5 h-px bg-border" aria-hidden="true" />
          {datum.typeCounts.map((typeCount) => (
            <ChartTooltipRow
              key={typeCount.type}
              label={getPlatformLabel(typeCount.type)}
              value={formatFullNumber(typeCount.count)}
              numeric
            />
          ))}
        </>
      )}
      {count > 0 && (
        <div className="text-[11px] text-muted-foreground">
          {isSelected ? t('insights.publication.tooltipClose') : t('insights.publication.tooltipInspect')}
        </div>
      )}
    </ChartTooltipCard>
  );
}

interface DistributionBarChartProps {
  data: HistogramDatum[];
  onSelectBucket: (bucket: keyof PublicationDelayBuckets) => void;
  selectedBucket: keyof PublicationDelayBuckets | null;
}

const DistributionBarChart = memo(function DistributionBarChart({
  data,
  onSelectBucket,
  selectedBucket,
}: DistributionBarChartProps) {
  const renderBarShape = useCallback((props: BarShapeProps) => {
    const payload = props.payload as Partial<HistogramDatum> | undefined;
    return <Rectangle {...props} data-bucket={payload?.key} fill={payload?.fill ?? props.fill} />;
  }, []);

  return (
    <BarChart
      data={data}
      margin={{ top: 36, right: 12, left: 12, bottom: 4 }}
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
      <ChartTooltip cursor={CHART_TOOLTIP_CURSOR} content={<DistributionTooltip selectedBucket={selectedBucket} />} />
      <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56} shape={renderBarShape} isAnimationActive={false}>
        <LabelList dataKey="summary" position="top" offset={6} className={CHART_LABEL_LIST_CLASS} />
      </Bar>
    </BarChart>
  );
});

interface PublicationDistributionChartProps {
  buckets: PublicationDelayBuckets;
  bucketTypeCounts: BucketTypeCounts;
  activeSampleSize: number;
  requestedSampleSize: number;
  selectedBucket: keyof PublicationDelayBuckets | null;
  selectedCellType?: ProjectTypeFilter;
  onSelectBucket: (bucket: keyof PublicationDelayBuckets, cellType?: ProjectTypeFilter) => void;
  viewMode?: ChartViewMode;
  exportCsv?: CsvExportConfig;
  isLoading: boolean;
}

export function PublicationDistributionChart({
  buckets,
  bucketTypeCounts,
  activeSampleSize,
  requestedSampleSize,
  selectedBucket,
  selectedCellType = 'all',
  onSelectBucket,
  viewMode = 'chart',
  exportCsv,
  isLoading,
}: PublicationDistributionChartProps) {
  const { t } = useT();

  const histogramData = useMemo<HistogramDatum[]>(
    () =>
      BUCKET_META.map(({ key, fill, labelKey }) => {
        const count = buckets[key];
        const share = activeSampleSize > 0 ? Math.round((count / activeSampleSize) * 100) : 0;
        const typeCounts = Object.entries(bucketTypeCounts[key])
          .map(([type, typeCount]) => ({ type, count: typeCount }))
          .sort((a, b) => b.count - a.count);
        return {
          key,
          bucket: t(labelKey),
          count,
          summary: `${count} (${share}%)`,
          fill,
          typeCounts,
        };
      }),
    [buckets, bucketTypeCounts, activeSampleSize, t]
  );

  const header = <DistributionHeader />;

  const footer = isLoading ? (
    <Skeleton className="h-4 w-64" />
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {activeSampleSize > 0 ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="flex w-fit cursor-help items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline hover:decoration-dotted">
                <Info className="size-3.5 shrink-0" aria-hidden="true" />
                {t('insights.publication.bucketHint')}
              </span>
            }
          />
          <TooltipContent>{t('insights.publication.bucketHintTooltip')}</TooltipContent>
        </Tooltip>
      ) : (
        <span />
      )}
      <Text variant="small" muted className="shrink-0 font-mono text-xs">
        {activeSampleSize < requestedSampleSize
          ? t('insights.publication.measuredCount', { count: activeSampleSize })
          : t('insights.publication.measured', { count: activeSampleSize, total: requestedSampleSize })}
      </Text>
    </div>
  );

  return (
    <ChartPanel
      isLoading={isLoading}
      skeletonClassName={cn(CHART_HEIGHT_CLASS, 'rounded-md')}
      header={header}
      exportCsv={exportCsv}
      footer={footer}
    >
      {activeSampleSize === 0 ? (
        <div className={cn('flex items-center justify-center', CHART_HEIGHT_CLASS)}>
          <Text variant="small" muted className="block text-center text-xs">
            {t('insights.publication.empty')}
          </Text>
        </div>
      ) : viewMode === 'table' ? (
        <BucketTypeMatrixTable
          rows={BUCKET_META.map(({ key, fill, labelKey }) => {
            const totalCount = buckets[key];
            return {
              key,
              label: t(labelKey),
              color: fill,
              totalCount,
              sharePercent: activeSampleSize > 0 ? (totalCount / activeSampleSize) * 100 : 0,
              byType: bucketTypeCounts[key] ?? {},
            };
          })}
          selectedKey={selectedBucket}
          selectedType={selectedCellType}
          onSelectCell={onSelectBucket}
          ariaLabel={t('insights.publication.distributionHeading')}
        />
      ) : (
        <ChartContainer
          config={HISTOGRAM_CONFIG}
          data-selected-bucket={selectedBucket ?? ''}
          className={cn(
            CHART_HEIGHT_CLASS,
            "cursor-pointer [&_.recharts-surface]:cursor-pointer [&_[data-bucket]]:transition-opacity [&_[data-bucket]]:duration-200 [&:not([data-selected-bucket=''])_[data-bucket]]:opacity-35 [&[data-selected-bucket='ninetyTo180d']_[data-bucket='ninetyTo180d']]:opacity-100 [&[data-selected-bucket='oneTo7d']_[data-bucket='oneTo7d']]:opacity-100 [&[data-selected-bucket='over180d']_[data-bucket='over180d']]:opacity-100 [&[data-selected-bucket='sevenTo30d']_[data-bucket='sevenTo30d']]:opacity-100 [&[data-selected-bucket='thirtyTo90d']_[data-bucket='thirtyTo90d']]:opacity-100 [&[data-selected-bucket='under1d']_[data-bucket='under1d']]:opacity-100"
          )}
        >
          <DistributionBarChart data={histogramData} onSelectBucket={onSelectBucket} selectedBucket={selectedBucket} />
        </ChartContainer>
      )}
    </ChartPanel>
  );
}
