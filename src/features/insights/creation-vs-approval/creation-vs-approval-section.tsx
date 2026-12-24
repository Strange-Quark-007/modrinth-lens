'use client';

import { cn } from 'cn';
import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_TOOLTIP_CURSOR, ChartPanel } from '@/components/charts/chart-panel';
import { ChartRangeSelectionBar, useChartRangeSelection } from '@/components/charts/chart-range-selection';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { MILESTONE_LINE_COLOR, MilestoneLabel } from '@/components/charts/milestone-label';
import {
  type ChartClickState,
  PinnedChartTooltip,
  usePinnedChartPoint,
} from '@/components/charts/pinned-chart-tooltip';
import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CreationVsApprovalPoint, TrendGranularityParam } from '@/db/types';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import { useInsightsCreationVsApproval } from '@/hooks/modrinth/usePublicationTimes';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatFullNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

type TrendRange = (typeof DAY_RANGE_OPTIONS)[number];

const DAY_RANGE_OPTIONS = [14, 30, 60, 90, 180, 365, 730, 'all'] as const;
const GRANULARITY_OPTIONS: readonly TrendGranularityParam[] = ['auto', 'day', 'week', 'month'] as const;

const CHART_CONFIG = {
  createdCount: {
    label: 'Created',
    color: 'var(--chart-1)',
  },
  approvedCount: {
    label: 'Approved',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

interface ChartPoint extends CreationVsApprovalPoint {
  label: string;
  isCurrent: boolean;
}

function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatFullDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function CreationVsApprovalSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [days, setDays] = useState<TrendRange>(30);
  const [granularity, setGranularity] = useState<TrendGranularityParam>('auto');

  const isDailyAllowed = days !== 'all' && days <= 180;
  const isWeeklyAllowed = days !== 'all' && days <= 365;
  const query = useInsightsCreationVsApproval(selectedType, days, granularity);
  const rangeOptions = DAY_RANGE_OPTIONS.map((value) => ({
    value: String(value),
    label: value === 'all' ? t('insights.approvalTrends.range.all') : t(`insights.approvalTrends.range.${value}d`),
  }));
  const granularityOptions = GRANULARITY_OPTIONS.map((value) => ({
    value,
    label: t(`insights.approvalTrends.granularity.${value}`),
    disabled: (value === 'day' && !isDailyAllowed) || (value === 'week' && !isWeeklyAllowed),
  }));

  const chartPoints = useMemo<ChartPoint[]>(
    () =>
      query.points.map((point, index) => {
        const date = new Date(`${point.date}T00:00:00Z`);
        const label =
          query.granularity === 'month'
            ? date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
            : formatShortDate(point.date);
        return {
          ...point,
          label,
          isCurrent: index === query.points.length - 1,
        };
      }),
    [query.points, query.granularity]
  );

  const { chartWrapperRef, pinned, handleChartClick, clearPinned } = usePinnedChartPoint(chartPoints);
  const {
    isDragging,
    highlightBounds,
    selectedSlice,
    handleMouseDown,
    handleMouseMove,
    consumeSuppressedClick,
    clearSelection,
  } = useChartRangeSelection(chartPoints, clearPinned);

  const onChartClick = (state: ChartClickState | null) => {
    if (consumeSuppressedClick()) {
      return;
    }
    handleChartClick(state);
  };

  const coveragePoint = query.coverageBucket
    ? (chartPoints.find((point) => point.date === query.coverageBucket) ?? null)
    : null;
  const coverageDateLabel = query.coverageStart ? formatFullDate(query.coverageStart) : null;
  const aiPolicyPoint = useMemo(() => {
    const targetDate =
      query.granularity === 'month' ? '2026-08-01' : query.granularity === 'week' ? '2026-08-10' : '2026-08-13';
    return chartPoints.find((point) => point.date === targetDate) ?? null;
  }, [chartPoints, query.granularity]);
  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();

  const selectionSummary = useMemo(() => {
    if (!selectedSlice || selectedSlice.points.length === 0) {
      return null;
    }
    const first = selectedSlice.points[0]!;
    const last = selectedSlice.points[selectedSlice.points.length - 1]!;
    const createdSum = selectedSlice.points.reduce((sum, p) => sum + p.createdCount, 0);
    const approvedSum = selectedSlice.points.reduce((sum, p) => sum + p.approvedCount, 0);
    const rangeLabel =
      query.granularity === 'month'
        ? `${first.label} – ${last.label}`
        : `${formatFullDate(first.date)} – ${formatFullDate(last.date)}`;
    const unitKey =
      query.granularity === 'month'
        ? 'insights.trends.selection.unitMonth'
        : query.granularity === 'week'
          ? 'insights.trends.selection.unitWeek'
          : 'insights.trends.selection.unitDay';
    const count = selectedSlice.points.length;
    return {
      rangeLabel,
      bucketLabel: t('insights.trends.selection.buckets', { count, unit: t(unitKey, { count }) }),
      createdSum,
      approvedSum,
    };
  }, [query.granularity, selectedSlice, t]);

  const exportCsv: CsvExportConfig = {
    filename: `created-vs-approved-${selectedType}-${days === 'all' ? 'all' : `${days}d`}.csv`,
    headers: ['date', 'granularity', 'created_count', 'approved_count', 'cache_coverage_start'],
    rows: chartPoints.map((point) => [
      point.date,
      query.granularity,
      point.createdCount,
      point.approvedCount,
      query.coverageStart ?? '',
    ]),
  };

  function renderPointTooltipCard(point: ChartPoint) {
    const baseTitle =
      query.granularity === 'week'
        ? t('insights.trends.weekOf', { date: formatFullDate(point.date) })
        : query.granularity === 'month'
          ? point.label
          : formatFullDate(point.date);
    const title = `${baseTitle}${point.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}`;
    return (
      <ChartTooltipCard title={title}>
        <ChartTooltipRow
          label={t('insights.creationVsApproval.legend.created')}
          value={formatFullNumber(point.createdCount)}
          color="var(--color-createdCount)"
          numeric
        />
        <ChartTooltipRow
          label={t('insights.creationVsApproval.legend.approved')}
          value={formatFullNumber(point.approvedCount)}
          color="var(--color-approvedCount)"
          numeric
        />
      </ChartTooltipCard>
    );
  }

  return (
    <section id="creation-vs-approval" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.creationVsApproval.heading')}
          </Heading>
          <Text variant="small" muted className="block text-sm">
            {t('insights.creationVsApproval.description')}
          </Text>
        </div>
        {!query.isLoading && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.creationVsApproval.summary', {
              created: formatCompactNumber(query.totalCreated),
              approved: formatCompactNumber(query.totalApproved),
              c: (chunk) => <NumberTooltip value={query.totalCreated}>{chunk}</NumberTooltip>,
              a: (chunk) => <NumberTooltip value={query.totalApproved}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={setSelectedType} />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            modal={false}
            value={granularity}
            items={granularityOptions}
            onValueChange={(value) => {
              if (value) {
                setGranularity(value as TrendGranularityParam);
                clearSelection();
              }
            }}
          >
            <SelectTrigger
              aria-label={t('aria.trendGranularity')}
              label={t('label.interval')}
              className="w-full sm:w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {granularityOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            modal={false}
            value={String(days)}
            items={rangeOptions}
            onValueChange={(value) => {
              if (value) {
                const nextDays = value === 'all' ? 'all' : (Number(value) as TrendRange);
                setDays(nextDays);
                if (
                  (granularity === 'day' && (nextDays === 'all' || nextDays > 180)) ||
                  (granularity === 'week' && (nextDays === 'all' || nextDays > 365))
                ) {
                  setGranularity('auto');
                }
                clearSelection();
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.timeRange')} label={t('label.range')} className="w-full sm:w-48">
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
      </div>

      {query.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.creationVsApproval.error', { message: query.error.message })}
        </Text>
      ) : (
        <ChartPanel
          isLoading={query.isLoading}
          skeletonClassName="h-[240px] w-full rounded-md"
          exportCsv={exportCsv}
          footer={
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: 'var(--chart-1)' }}
                    aria-hidden="true"
                  />
                  <span>{t('insights.creationVsApproval.legend.created')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: 'var(--chart-2)' }}
                    aria-hidden="true"
                  />
                  <span>{t('insights.creationVsApproval.legend.approved')}</span>
                </span>
                {coveragePoint && coverageDateLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block w-3.5 border-t-2 border-dashed border-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{t('insights.creationVsApproval.coverageLine', { date: coverageDateLabel })}</span>
                  </span>
                )}
                {aiPolicyPoint && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block w-3.5 border-t-2 border-dashed"
                      style={{ borderColor: MILESTONE_LINE_COLOR }}
                      aria-hidden="true"
                    />
                    <span>{t('insights.milestones.aiPolicy')}</span>
                  </span>
                )}
              </div>
              <Text variant="small" muted className="block text-xs">
                {coveragePoint && coverageDateLabel
                  ? `${t('insights.creationVsApproval.coverageNote', { date: coverageDateLabel, type: typeLabel })} `
                  : ''}
                {t('insights.trends.interactionHint')}
              </Text>
            </div>
          }
        >
          {selectionSummary && (
            <ChartRangeSelectionBar
              rangeLabel={selectionSummary.rangeLabel}
              bucketLabel={selectionSummary.bucketLabel}
              onClear={clearSelection}
            >
              <span>
                <span className="text-muted-foreground">{t('insights.trends.selection.created')}: </span>
                <span className="font-semibold text-foreground">{formatFullNumber(selectionSummary.createdSum)}</span>
              </span>
              <span>
                <span className="text-muted-foreground">{t('insights.trends.selection.approved')}: </span>
                <span className="font-semibold text-foreground">{formatFullNumber(selectionSummary.approvedSum)}</span>
              </span>
            </ChartRangeSelectionBar>
          )}
          <div ref={chartWrapperRef} className={cn('relative', isDragging && 'select-none')}>
            {pinned && (
              <PinnedChartTooltip left={pinned.left} top={pinned.top} onUnpin={clearPinned}>
                {renderPointTooltipCard(pinned.point)}
              </PinnedChartTooltip>
            )}
            <ChartContainer config={CHART_CONFIG} className="h-[240px] w-full">
              <LineChart
                data={chartPoints}
                margin={{ top: 22, right: 16, left: 4, bottom: 4 }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onClick={onChartClick}
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} minTickGap={24} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tick={CHART_AXIS_TICK}
                  tickFormatter={(value) => formatCompactNumber(Number(value))}
                />
                {coveragePoint && (
                  <ReferenceLine
                    x={coveragePoint.label}
                    stroke="var(--muted-foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />
                )}
                {aiPolicyPoint && (
                  <ReferenceLine
                    x={aiPolicyPoint.label}
                    stroke={MILESTONE_LINE_COLOR}
                    strokeDasharray="3 3"
                    strokeOpacity={0.85}
                    label={
                      <MilestoneLabel
                        title={t('insights.milestones.aiPolicy')}
                        subtitle={t(
                          query.granularity === 'day'
                            ? 'insights.milestones.aiPolicyExactDate'
                            : 'insights.milestones.aiPolicyDate'
                        )}
                      />
                    }
                  />
                )}
                {highlightBounds && (
                  <ReferenceArea
                    x1={highlightBounds.x1}
                    x2={highlightBounds.x2}
                    fill="var(--primary)"
                    fillOpacity={0.12}
                    stroke="var(--primary)"
                    strokeOpacity={0.35}
                    ifOverflow="extendDomain"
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
                    const point = payload[0]?.payload as ChartPoint | undefined;
                    return point ? renderPointTooltipCard(point) : null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="createdCount"
                  stroke="var(--color-createdCount)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="approvedCount"
                  stroke="var(--color-approvedCount)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          </div>
        </ChartPanel>
      )}
    </section>
  );
}
