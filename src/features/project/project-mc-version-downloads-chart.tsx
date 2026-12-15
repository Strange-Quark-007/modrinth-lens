import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, ChartPanel } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatFullNumber } from '@/lib/format';

import { DownloadRangeSelect } from './download-range-select';
import {
  applyDownloadRange,
  DOWNLOAD_RANGES,
  type DownloadRange,
  isDownloadRangeAvailable,
} from './download-rank-range';
import type { McVersionDownloadsRow, ProjectVersionAnalytics } from './project-analytics';

interface ProjectMcVersionDownloadsChartProps {
  analytics: ProjectVersionAnalytics;
  isLoading: boolean;
}

export function ProjectMcVersionDownloadsChart({ analytics, isLoading }: ProjectMcVersionDownloadsChartProps) {
  const { t } = useT();
  const [range, setRange] = useState<DownloadRange>('top5');

  const chartConfig = {
    downloads: {
      label: t('label.downloads'),
      color: 'var(--chart-1)',
    },
  } satisfies ChartConfig;

  const rows = analytics.mcVersionDownloads;
  const rangeOptions = DOWNLOAD_RANGES.filter((value) => isDownloadRangeAvailable(value, rows.length));
  const effectiveRange: DownloadRange = rangeOptions.includes(range) ? range : 'all';
  const visibleRows = applyDownloadRange(rows, effectiveRange, (row) => row.downloads);

  if (rows.length === 0) {
    return (
      <section className="space-y-4">
        <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
          {t('project.mcVersionDownloads.heading')}
        </Heading>
        <ChartPanel isLoading={isLoading} skeletonClassName="h-[260px] w-full rounded-md">
          <Text variant="small" muted className="text-sm">
            {t('project.mcVersionDownloads.empty')}
          </Text>
        </ChartPanel>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
          {t('project.mcVersionDownloads.heading')}
        </Heading>
        <DownloadRangeSelect
          value={effectiveRange}
          options={rangeOptions}
          onChange={setRange}
          label={t('project.mcVersionDownloads.selectLabel')}
          ariaLabel={t('project.mcVersionDownloads.rangeAria')}
        />
      </div>

      <ChartPanel
        footer={
          <Text variant="small" muted className="block text-xs">
            {t('project.mcVersionDownloads.caption')}
          </Text>
        }
      >
        <ChartContainer config={chartConfig} className="h-[260px] w-full">
          <BarChart data={visibleRows} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="mcVersion"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={20}
              height={30}
              tick={CHART_AXIS_TICK}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              tick={CHART_AXIS_TICK}
              tickFormatter={(value) => formatCompactNumber(Number(value))}
              label={{
                value: t('label.downloads'),
                angle: -90,
                position: 'insideLeft',
                style: { fontSize: 11, fill: 'var(--muted-foreground)' },
              }}
            />
            <ChartTooltip
              cursor={true}
              content={({ active, payload }) => {
                if (!active || !payload?.length) {
                  return null;
                }
                const row = payload[0]?.payload as McVersionDownloadsRow | undefined;
                if (!row) {
                  return null;
                }
                return (
                  <ChartTooltipCard title={row.mcVersion}>
                    <ChartTooltipRow label={t('label.downloads')} value={formatFullNumber(row.downloads)} numeric />
                    {row.buildCount > 0 ? (
                      <ChartTooltipRow
                        label={t('project.mcVersionDownloads.tooltip.builds')}
                        value={formatFullNumber(row.buildCount)}
                        numeric
                      />
                    ) : null}
                  </ChartTooltipCard>
                );
              }}
            />
            <Bar dataKey="downloads" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ChartContainer>
      </ChartPanel>
    </section>
  );
}
