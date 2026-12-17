'use client';

import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_LABEL_LIST_CLASS, CHART_TOOLTIP_CURSOR } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/utils';
import { formatFullNumber, formatPercent } from '@/lib/format';

/** Chart datum for one Minecraft release's active-project support share. */
export interface VersionSupportDatum {
  series: string;
  percent: number;
  supportedCount: number | null;
  totalCount: number | null;
  releasedLabel: string;
  summary: string;
  fill: string;
}

const CHART_CONFIG = {
  percent: {
    label: 'Support',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

interface VersionSupportChartProps {
  data: VersionSupportDatum[];
  expectedCount?: number;
  isLoading?: boolean;
}

export function VersionSupportChart({ data, expectedCount = 0, isLoading = false }: VersionSupportChartProps) {
  const { t } = useT();
  const chartHeight = Math.max(160, Math.max(data.length, expectedCount) * 36 + 24);

  if (isLoading && data.length === 0) {
    return <Skeleton style={{ height: chartHeight }} className="w-full rounded-md" />;
  }

  if (!isLoading && data.length === 0) {
    return (
      <Text variant="small" muted className="block text-sm">
        {t('insights.versionSupport.empty')}
      </Text>
    );
  }

  return (
    <ChartContainer config={CHART_CONFIG} style={{ height: chartHeight }} className="w-full">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 56, left: 8, bottom: 4 }}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="series" type="category" tickLine={false} axisLine={false} width={48} tick={CHART_AXIS_TICK} />
        <XAxis type="number" domain={[0, 100]} hide />
        <ChartTooltip
          cursor={CHART_TOOLTIP_CURSOR}
          content={({ active, payload }) => {
            if (!active || !payload?.length) {
              return null;
            }
            const datum = payload[0]?.payload as VersionSupportDatum | undefined;
            if (!datum) {
              return null;
            }
            return (
              <ChartTooltipCard title={datum.series} subtitle={datum.releasedLabel}>
                <ChartTooltipRow
                  label={t('insights.versionSupport.tooltip.share')}
                  value={formatPercent(datum.percent)}
                  numeric
                />
                <ChartTooltipRow
                  label={t('insights.versionSupport.tooltip.supported')}
                  value={`${formatFullNumber(datum.supportedCount)} / ${formatFullNumber(datum.totalCount)}`}
                  numeric
                />
              </ChartTooltipCard>
            );
          }}
        />
        <Bar dataKey="percent" radius={4} barSize={20} isAnimationActive={false}>
          {data.map((entry) => (
            <Cell key={entry.series} fill={entry.fill} />
          ))}
          <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
