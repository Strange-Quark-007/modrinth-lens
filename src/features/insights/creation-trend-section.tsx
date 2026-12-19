'use client';

import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_TOOLTIP_CURSOR, ChartPanel } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { MILESTONE_LINE_COLOR, MilestoneLabel } from '@/components/charts/milestone-label';
import { PinnedChartTooltip, usePinnedChartPoint } from '@/components/charts/pinned-chart-tooltip';
import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import {
  type CreationRange,
  type CreationTrendPoint,
  useModrinthCreationTrend,
} from '@/hooks/modrinth/useProjectTrends';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatFullNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

const RANGE_OPTIONS: readonly CreationRange[] = ['6m', '1y', '2y', '3y', '5y', 'all'] as const;

const CREATION_CHART_CONFIG = {
  count: {
    label: 'Created',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export function CreationTrendSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [range, setRange] = useState<CreationRange>('1y');

  const trend = useModrinthCreationTrend(selectedType, range);
  const { chartWrapperRef, pinned, handleChartClick, clearPinned } = usePinnedChartPoint(trend.points);
  const rangeOptions = RANGE_OPTIONS.map((value) => ({
    value,
    label: t(`insights.creation.range.${value}`),
  }));

  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();
  const aiPolicyPoint = trend.points.find((point) => point.key === '2026-08' || point.key === '2026-Q3') ?? null;

  const exportCsv: CsvExportConfig = {
    filename: `project-creation-${selectedType}-${range}.csv`,
    headers: ['period', 'created_count', 'in_progress'],
    rows: trend.points.map((point) => [point.label, point.count, Boolean(point.isCurrent)]),
  };

  return (
    <section id="creation-trend" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.creation.heading')}
        </Heading>
        {trend.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.creation.total', {
              count: formatCompactNumber(trend.totalCount),
              type: typeLabel,
              n: (chunk) => <NumberTooltip value={trend.totalCount ?? 0}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={setSelectedType} />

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

      {trend.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.creation.error', { message: trend.error.message })}
        </Text>
      ) : (
        <ChartPanel
          isLoading={trend.isLoading}
          skeletonClassName="h-[240px] w-full rounded-md"
          exportCsv={exportCsv}
          footer={
            <div className="space-y-2">
              {aiPolicyPoint && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block w-3.5 border-t-2 border-dashed"
                      style={{ borderColor: MILESTONE_LINE_COLOR }}
                      aria-hidden="true"
                    />
                    <span>{t('insights.milestones.aiPolicy')}</span>
                  </span>
                </div>
              )}
              <Text variant="small" muted className="block text-xs">
                {t('insights.creation.note')}
              </Text>
            </div>
          }
        >
          <div ref={chartWrapperRef} className="relative">
            {pinned && (
              <PinnedChartTooltip left={pinned.left} top={pinned.top} onUnpin={clearPinned}>
                <ChartTooltipCard
                  title={`${pinned.point.label}${pinned.point.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}`}
                >
                  <ChartTooltipRow
                    label={t('insights.creation.tooltip.count')}
                    value={formatFullNumber(pinned.point.count)}
                    color="var(--color-count)"
                    numeric
                  />
                </ChartTooltipCard>
              </PinnedChartTooltip>
            )}
            <ChartContainer config={CREATION_CHART_CONFIG} className="h-[240px] w-full">
              <AreaChart
                data={trend.points}
                margin={{ top: 22, right: 16, left: 4, bottom: 4 }}
                onClick={handleChartClick}
              >
                <defs>
                  <linearGradient id="creationFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-count)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-count)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tick={CHART_AXIS_TICK}
                  tickFormatter={(value) => formatCompactNumber(Number(value))}
                />
                {aiPolicyPoint && (
                  <ReferenceLine
                    x={aiPolicyPoint.label}
                    stroke={MILESTONE_LINE_COLOR}
                    strokeDasharray="3 3"
                    strokeOpacity={0.85}
                    label={
                      <MilestoneLabel
                        title={t('insights.milestones.aiPolicy')}
                        subtitle={t('insights.milestones.aiPolicyDate')}
                      />
                    }
                  />
                )}
                {pinned && (
                  <ReferenceLine
                    x={pinned.label}
                    stroke="var(--foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.7}
                  />
                )}
                <ChartTooltip
                  cursor={CHART_TOOLTIP_CURSOR}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) {
                      return null;
                    }
                    const payloadItem = payload[0];
                    const point = payloadItem?.payload as CreationTrendPoint | undefined;
                    if (!payloadItem || !point) {
                      return null;
                    }
                    const title = `${point.label}${point.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}`;

                    return (
                      <ChartTooltipCard title={title}>
                        <ChartTooltipRow
                          label={t('insights.creation.tooltip.count')}
                          value={formatFullNumber(Number(payloadItem.value))}
                          color="var(--color-count)"
                          numeric
                        />
                      </ChartTooltipCard>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--color-count)"
                  strokeWidth={2}
                  fill="url(#creationFill)"
                  dot={{ r: 3, fill: 'var(--color-count)', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ChartContainer>
          </div>
        </ChartPanel>
      )}
    </section>
  );
}
