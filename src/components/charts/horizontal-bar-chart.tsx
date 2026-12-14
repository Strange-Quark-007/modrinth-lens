'use client';

import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';

import { CHART_AXIS_TICK, CHART_LABEL_LIST_CLASS, CHART_TOOLTIP_CURSOR } from './chart-panel';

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

function HorizontalBarTooltip() {
  return (
    <ChartTooltipContent
      hideLabel
      formatter={(value, _name, item) => (
        <div className="flex w-full items-center justify-between gap-4 font-mono text-xs">
          <span className="font-sans text-muted-foreground">{item.payload.label}</span>
          <span className="font-semibold tabular-nums text-foreground">{Number(value).toLocaleString('en-US')}</span>
        </div>
      )}
    />
  );
}

function HorizontalBarShape(props: BarShapeProps) {
  return <Rectangle {...props} fill={(props.payload as HorizontalBarDatum | undefined)?.fill ?? props.fill} />;
}

interface HorizontalBarSeriesProps<T extends HorizontalBarDatum> {
  barClassName?: string;
  onBarClick?: (datum: T) => void;
}

function HorizontalBarSeries<T extends HorizontalBarDatum>({ barClassName, onBarClick }: HorizontalBarSeriesProps<T>) {
  return (
    <Bar
      dataKey="count"
      radius={4}
      barSize={22}
      className={barClassName}
      shape={HorizontalBarShape}
      onClick={
        onBarClick
          ? (entry) => {
              const datum = entry?.payload as T | undefined;
              if (datum) {
                onBarClick(datum);
              }
            }
          : undefined
      }
    >
      <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
    </Bar>
  );
}

interface HorizontalBarChartProps<T extends HorizontalBarDatum> {
  data: T[];
  title?: string;
  height?: number;
  rightMargin?: number;
  isLoading?: boolean;
  onBarClick?: (datum: T) => void;
  barClassName?: string;
}

export function HorizontalBarChart<T extends HorizontalBarDatum>({
  data,
  title,
  height,
  rightMargin = 96,
  isLoading = false,
  onBarClick,
  barClassName,
}: HorizontalBarChartProps<T>) {
  const chartHeight = height ?? Math.max(160, data.length * 40 + 24);

  return (
    <div className="space-y-2">
      {title && <div className="text-lg font-medium text-foreground">{title}</div>}
      {isLoading ? (
        <Skeleton style={{ height: chartHeight }} className="w-full rounded-md" />
      ) : (
        <ChartContainer config={DEFAULT_CHART_CONFIG} style={{ height: chartHeight }} className="w-full">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: rightMargin, left: 8, bottom: 4 }}>
            <CartesianGrid horizontal={false} />
            <YAxis
              dataKey="label"
              type="category"
              tickLine={false}
              axisLine={false}
              width={112}
              tick={CHART_AXIS_TICK}
            />
            <XAxis type="number" hide />
            <ChartTooltip cursor={CHART_TOOLTIP_CURSOR} content={<HorizontalBarTooltip />} />
            <HorizontalBarSeries barClassName={barClassName} onBarClick={onBarClick} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}
