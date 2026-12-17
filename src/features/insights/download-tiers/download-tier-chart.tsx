'use client';

import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_LABEL_LIST_CLASS, CHART_TOOLTIP_CURSOR } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { CHART_PALETTE } from '@/constants/constants';
import type { DownloadTierKey } from '@/hooks/modrinth/useDownloadTiers';
import { useT } from '@/i18n/utils';
import { formatFullNumber, formatPercent } from '@/lib/format';

/** Chart colors for each download tier. */
export const DOWNLOAD_TIER_COLORS: Record<DownloadTierKey, string> = {
  upto100: CHART_PALETTE.rose,
  upto1k: CHART_PALETTE.orange,
  upto10k: CHART_PALETTE.amber,
  upto100k: CHART_PALETTE.emerald,
  upto1m: CHART_PALETTE.teal,
  upto10m: CHART_PALETTE.sky,
  over10m: CHART_PALETTE.violet,
};

/** Chart datum for one download tier. */
export interface DownloadTierDatum {
  key: DownloadTierKey;
  label: string;
  count: number;
  sharePercent: number;
  summary: string;
  fill: string;
}

const CHART_CONFIG = {
  count: {
    label: 'Projects',
    color: CHART_PALETTE.sky,
  },
} satisfies ChartConfig;

function DownloadTierBarShape(props: BarShapeProps) {
  return <Rectangle {...props} fill={(props.payload as DownloadTierDatum | undefined)?.fill ?? props.fill} />;
}

interface DownloadTierChartProps {
  data: DownloadTierDatum[];
  onBarClick?: (datum: DownloadTierDatum) => void;
}

export function DownloadTierChart({ data, onBarClick }: DownloadTierChartProps) {
  const { t } = useT();
  const chartHeight = Math.max(160, data.length * 40 + 24);

  return (
    <ChartContainer
      config={CHART_CONFIG}
      style={{ height: chartHeight }}
      className="w-full cursor-pointer [&_.recharts-surface]:cursor-pointer"
    >
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 104, left: 8, bottom: 4 }}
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
        <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={96} tick={CHART_AXIS_TICK} />
        <XAxis type="number" hide />
        <ChartTooltip
          cursor={CHART_TOOLTIP_CURSOR}
          content={({ active, payload }) => {
            if (!active || !payload?.length) {
              return null;
            }
            const datum = payload[0]?.payload as DownloadTierDatum | undefined;
            if (!datum) {
              return null;
            }
            return (
              <ChartTooltipCard title={datum.label}>
                <ChartTooltipRow label={t('chart.projects')} value={formatFullNumber(datum.count)} numeric />
                <ChartTooltipRow
                  label={t('insights.downloadTiers.share')}
                  value={formatPercent(datum.sharePercent)}
                  numeric
                />
              </ChartTooltipCard>
            );
          }}
        />
        <Bar dataKey="count" radius={4} barSize={22} shape={DownloadTierBarShape}>
          <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
