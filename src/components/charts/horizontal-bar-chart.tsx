'use client';

import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/utils';
import { formatFullNumber } from '@/lib/format';

import { CHART_AXIS_TICK, CHART_LABEL_LIST_CLASS, CHART_TOOLTIP_CURSOR } from './chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from './chart-tooltip';

/** Minimal datum rendered by {@link HorizontalBarChart}. */
export interface HorizontalBarDatum {
  label: string;
  count: number;
  summary: string;
  fill: string;
}

const DEFAULT_CHART_CONFIG = {
  count: {
    label: 'Projects',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

function HorizontalBarShape(props: BarShapeProps) {
  return <Rectangle {...props} fill={(props.payload as HorizontalBarDatum | undefined)?.fill ?? props.fill} />;
}

interface HorizontalBarSeriesProps<T extends HorizontalBarDatum> {
  barClassName?: string;
  onBarClick?: (datum: T) => void;
}

function HorizontalBarSeries<T extends HorizontalBarDatum>({ barClassName }: HorizontalBarSeriesProps<T>) {
  return (
    <Bar dataKey="count" radius={4} barSize={22} className={barClassName} shape={HorizontalBarShape}>
      <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
    </Bar>
  );
}

interface HorizontalBarChartProps<T extends HorizontalBarDatum> {
  data: T[];
  title?: string;
  height?: number;
  rightMargin?: number;
  labelWidth?: number;
  isLoading?: boolean;
  onBarClick?: (datum: T) => void;
  barClassName?: string;
}

export function HorizontalBarChart<T extends HorizontalBarDatum>({
  data,
  title,
  height,
  rightMargin = 96,
  labelWidth = 112,
  isLoading = false,
  onBarClick,
  barClassName,
}: HorizontalBarChartProps<T>) {
  const { t } = useT();
  const chartHeight = height ?? Math.max(160, data.length * 40 + 24);

  return (
    <div className="space-y-2">
      {title && <div className="text-lg font-medium text-foreground">{title}</div>}
      {isLoading ? (
        <Skeleton style={{ height: chartHeight }} className="w-full rounded-md" />
      ) : (
        <ChartContainer
          config={DEFAULT_CHART_CONFIG}
          style={{ height: chartHeight }}
          className={onBarClick ? 'w-full cursor-pointer [&_.recharts-surface]:cursor-pointer' : 'w-full'}
        >
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: rightMargin, left: 8, bottom: 4 }}
            onClick={(state) => {
              if (!onBarClick) {
                return;
              }
              const datum = data.find((item) => item.label === state?.activeLabel);
              if (datum) {
                onBarClick(datum);
              }
            }}
          >
            <CartesianGrid horizontal={false} />
            <YAxis
              dataKey="label"
              type="category"
              tickLine={false}
              axisLine={false}
              width={labelWidth}
              tick={CHART_AXIS_TICK}
            />
            <XAxis type="number" hide />
            <ChartTooltip
              cursor={CHART_TOOLTIP_CURSOR}
              content={({ active, payload }) => {
                if (!active || !payload?.length) {
                  return null;
                }
                const datum = payload[0]?.payload as HorizontalBarDatum | undefined;
                if (!datum) {
                  return null;
                }
                return (
                  <ChartTooltipCard title={datum.label}>
                    <ChartTooltipRow label={t('chart.projects')} value={formatFullNumber(datum.count)} numeric />
                  </ChartTooltipCard>
                );
              }}
            />
            <HorizontalBarSeries barClassName={barClassName} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
