'use client';

import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_LABEL_LIST_CLASS, CHART_TOOLTIP_CURSOR } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { useT } from '@/i18n/utils';
import { formatDurationMs, formatFullNumber } from '@/lib/format';

/** Chart datum for one project type's approval delay. */
export interface ApprovalDelayDatum {
  type: string;
  label: string;
  medianMs: number;
  p90Ms: number | null;
  sampleSize: number;
  requestedSampleSize: number;
  summary: string;
  fill: string;
}

const CHART_CONFIG = {
  medianMs: {
    label: 'Median',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

function ApprovalDelayBarShape(props: BarShapeProps) {
  return <Rectangle {...props} fill={(props.payload as ApprovalDelayDatum | undefined)?.fill ?? props.fill} />;
}

interface ApprovalDelayChartProps {
  data: ApprovalDelayDatum[];
}

export function ApprovalDelayChart({ data }: ApprovalDelayChartProps) {
  const { t } = useT();
  const chartHeight = 6 * 40 + 24;

  return (
    <ChartContainer config={CHART_CONFIG} style={{ height: chartHeight }} className="w-full">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 72, left: 8, bottom: 4 }}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={112} tick={CHART_AXIS_TICK} />
        <XAxis type="number" hide />
        <ChartTooltip
          cursor={CHART_TOOLTIP_CURSOR}
          content={({ active, payload }) => {
            if (!active || !payload?.length) {
              return null;
            }
            const datum = payload[0]?.payload as ApprovalDelayDatum | undefined;
            if (!datum) {
              return null;
            }
            return (
              <ChartTooltipCard title={datum.label}>
                <ChartTooltipRow
                  label={t('insights.approvalDelay.tooltip.median')}
                  value={formatDurationMs(datum.medianMs)}
                  numeric
                />
                {datum.p90Ms !== null ? (
                  <ChartTooltipRow
                    label={t('insights.approvalDelay.tooltip.p90')}
                    value={formatDurationMs(datum.p90Ms)}
                    numeric
                  />
                ) : null}
                <ChartTooltipRow
                  label={t('insights.approvalDelay.tooltip.measured')}
                  value={
                    datum.sampleSize < datum.requestedSampleSize
                      ? formatFullNumber(datum.sampleSize)
                      : `${formatFullNumber(datum.sampleSize)} / ${formatFullNumber(datum.requestedSampleSize)}`
                  }
                  numeric
                />
              </ChartTooltipCard>
            );
          }}
        />
        <Bar dataKey="medianMs" radius={4} barSize={22} shape={ApprovalDelayBarShape}>
          <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
