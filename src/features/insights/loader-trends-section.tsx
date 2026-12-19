'use client';

import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_TOOLTIP_CURSOR, ChartPanel } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { CategoryPills } from '@/components/filters/category-pills';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CHART_COLORS } from '@/constants/constants';
import { LOADER_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useModrinthLoaderCohort } from '@/hooks/modrinth/useLoaderTrends';
import { type CreationRange } from '@/hooks/modrinth/useProjectTrends';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatFullNumber, formatPercent } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

const RANGE_OPTIONS: readonly CreationRange[] = ['6m', '1y', '2y', '3y', '5y'] as const;

interface LoaderCohortTooltipRow {
  label: string;
  isCurrent: boolean;
  total: number | null;
  counts: Record<string, number | null>;
  shares: Record<string, number | null>;
}

export function LoaderTrendsSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<BaseProjectType>('mod');
  const [range, setRange] = useState<CreationRange>('6m');

  const cohort = useModrinthLoaderCohort(selectedType, range);

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {
      total: { color: 'var(--muted-foreground)' },
    };
    cohort.loaders.forEach((loader, idx) => {
      config[loader.loader] = {
        label: getPlatformLabel(loader.loader),
        color: getPlatformColor(loader.loader) ?? CHART_COLORS[idx % CHART_COLORS.length],
      };
    });
    return config;
  }, [cohort.loaders]);

  const chartData = useMemo<Record<string, unknown>[]>(
    () =>
      cohort.points.map((point) => ({
        ...point.counts,
        label: point.label,
        isCurrent: point.isCurrent,
        total: point.total,
        counts: point.counts,
        shares: point.shares,
      })),
    [cohort.points]
  );

  const rangeOptions = RANGE_OPTIONS.map((value) => ({
    value,
    label: t(`insights.creation.range.${value}`),
  }));
  const typeLabel = t(`categories.${selectedType}`).toLowerCase();

  const exportCsv: CsvExportConfig = {
    filename: `loader-trends-${selectedType}-${range}.csv`,
    headers: ['period', 'total', ...cohort.loaders.map((loader) => loader.loader)],
    rows: cohort.points.map((point) => [
      point.label,
      point.total ?? '',
      ...cohort.loaders.map((loader) => point.counts[loader.loader] ?? ''),
    ]),
  };

  return (
    <section id="loader-trends" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.loaderTrends.heading')}
        </Heading>
        {cohort.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.loaderTrends.total', {
              count: formatCompactNumber(cohort.totalCount),
              type: typeLabel,
              n: (chunk) => <NumberTooltip value={cohort.totalCount ?? 0}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills options={LOADER_PROJECT_TYPES} selected={selectedType} onSelect={setSelectedType} />

        <Select
          modal={false}
          value={range}
          items={rangeOptions}
          onValueChange={(value) => {
            if (value) {
              setRange(value as CreationRange);
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.timeRange')} label={t('label.range')} className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {rangeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {cohort.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.loaderTrends.error', { message: cohort.error.message })}
        </Text>
      ) : (
        <ChartPanel
          isLoading={cohort.isLoading}
          skeletonClassName="h-[280px] w-full rounded-md"
          exportCsv={exportCsv}
          footer={
            <Text variant="small" muted className="block text-xs">
              {t('insights.loaderTrends.note')}
            </Text>
          }
        >
          <div className="space-y-3">
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <LineChart data={chartData} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  tick={CHART_AXIS_TICK}
                  tickFormatter={(value) => formatCompactNumber(Number(value))}
                />
                <ChartTooltip
                  cursor={CHART_TOOLTIP_CURSOR}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) {
                      return null;
                    }
                    const row = payload[0]?.payload as LoaderCohortTooltipRow | undefined;
                    if (!row) {
                      return null;
                    }
                    const title = `${row.label}${row.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}`;

                    return (
                      <ChartTooltipCard
                        title={title}
                        subtitle={`${t('insights.loaderTrends.tooltip.total')}: ${formatFullNumber(row.total)}`}
                      >
                        {cohort.loaders.map((loader, idx) => (
                          <ChartTooltipRow
                            key={loader.loader}
                            label={getPlatformLabel(loader.loader)}
                            value={`${formatPercent(row.shares[loader.loader] ?? null)} · ${formatCompactNumber(
                              row.counts[loader.loader] ?? null
                            )}`}
                            color={getPlatformColor(loader.loader) ?? CHART_COLORS[idx % CHART_COLORS.length]}
                            numeric
                          />
                        ))}
                      </ChartTooltipCard>
                    );
                  }}
                />
                <Line
                  key="total"
                  type="monotone"
                  dataKey="total"
                  stroke="var(--color-total)"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 3 }}
                  connectNulls
                />
                {cohort.loaders.map((loader) => (
                  <Line
                    key={loader.loader}
                    type="monotone"
                    dataKey={loader.loader}
                    stroke={`var(--color-${loader.loader})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ChartContainer>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {cohort.loaders.map((loader) => (
                <span key={loader.loader} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ backgroundColor: chartConfig[loader.loader]?.color }}
                  />
                  {getPlatformLabel(loader.loader)}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-3 border-t border-dashed border-muted-foreground" />
                {t('insights.loaderTrends.totalLabel')}
              </span>
            </div>
          </div>
        </ChartPanel>
      )}
    </section>
  );
}
