'use client';

import { cn } from 'cn';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from 'recharts';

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
import { Button } from '@/components/ui/button';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { DailyApprovalTrendPoint, TrendGranularityParam } from '@/db/types';
import { BASE_PROJECT_TYPES, PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import { useInsightsApprovalTrends } from '@/hooks/modrinth/usePublicationTimes';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatDurationMs, formatFullNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

import { PROJECT_TYPE_COLORS } from '../project-type-colors';

type TrendMetric = 'approvedCount' | 'medianMs';
type TrendRange = (typeof DAY_RANGE_OPTIONS)[number];

const DAY_RANGE_OPTIONS = [14, 30, 60, 90, 180, 365, 730, 'all'] as const;
const GRANULARITY_OPTIONS: readonly TrendGranularityParam[] = ['auto', 'day', 'week', 'month'] as const;

const APPROVAL_TRENDS_CONFIG = {
  approvedCount: {
    label: 'Total',
    color: 'var(--foreground)',
  },
  medianMs: {
    label: 'Median delay',
    color: 'var(--chart-1)',
  },
  mod: { label: 'Mods', color: PROJECT_TYPE_COLORS.mod },
  modpack: { label: 'Modpacks', color: PROJECT_TYPE_COLORS.modpack },
  resourcepack: { label: 'Resource Packs', color: PROJECT_TYPE_COLORS.resourcepack },
  shader: { label: 'Shaders', color: PROJECT_TYPE_COLORS.shader },
  plugin: { label: 'Plugins', color: PROJECT_TYPE_COLORS.plugin },
  datapack: { label: 'Data Packs', color: PROJECT_TYPE_COLORS.datapack },
} satisfies ChartConfig;

interface ChartPoint extends DailyApprovalTrendPoint {
  label: string;
  isCurrent: boolean;
  mod: number;
  modpack: number;
  resourcepack: number;
  shader: number;
  plugin: number;
  datapack: number;
}

function formatShortDayLabel(isoDay: string): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatFullDayLabel(isoDay: string): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function ApprovalTrendsSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [days, setDays] = useState<TrendRange>(30);
  const [granularity, setGranularity] = useState<TrendGranularityParam>('auto');
  const [metric, setMetric] = useState<TrendMetric>('approvedCount');

  const isDailyAllowed = days !== 'all' && days <= 180;
  const isWeeklyAllowed = days !== 'all' && days <= 365;
  const trends = useInsightsApprovalTrends(selectedType, days, granularity);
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
      trends.points.map((point, index) => {
        const date = new Date(`${point.day}T00:00:00Z`);
        const label =
          trends.granularity === 'month'
            ? date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
            : formatShortDayLabel(point.day);
        return {
          ...point,
          label,
          isCurrent: index === trends.points.length - 1,
          mod: point.byType?.mod ?? 0,
          modpack: point.byType?.modpack ?? 0,
          resourcepack: point.byType?.resourcepack ?? 0,
          shader: point.byType?.shader ?? 0,
          plugin: point.byType?.plugin ?? 0,
          datapack: point.byType?.datapack ?? 0,
        };
      }),
    [trends.points, trends.granularity]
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

  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();
  const isMedian = metric === 'medianMs';
  const showMultiTypeLines = selectedType === 'all' && metric === 'approvedCount';
  const coveragePoint = trends.coverageBucket
    ? (chartPoints.find((point) => point.day === trends.coverageBucket) ?? null)
    : null;
  const coverageDateLabel = trends.coverageStart ? formatFullDayLabel(trends.coverageStart) : null;
  const aiPolicyPoint = useMemo(() => {
    const targetDay =
      trends.granularity === 'month' ? '2026-08-01' : trends.granularity === 'week' ? '2026-08-10' : '2026-08-13';
    return chartPoints.find((point) => point.day === targetDay) ?? null;
  }, [chartPoints, trends.granularity]);

  const selectionSummary = useMemo(() => {
    if (!selectedSlice || selectedSlice.points.length === 0) {
      return null;
    }
    const first = selectedSlice.points[0]!;
    const last = selectedSlice.points[selectedSlice.points.length - 1]!;
    const approvedSum = selectedSlice.points.reduce((sum, p) => sum + p.approvedCount, 0);
    const medians = selectedSlice.points.map((p) => p.medianMs).filter((ms): ms is number => ms !== null);
    const minMedianMs = medians.length > 0 ? Math.min(...medians) : null;
    const maxMedianMs = medians.length > 0 ? Math.max(...medians) : null;
    const rangeLabel =
      trends.granularity === 'month'
        ? `${first.label} – ${last.label}`
        : `${formatFullDayLabel(first.day)} – ${formatFullDayLabel(last.day)}`;
    const unitKey =
      trends.granularity === 'month'
        ? 'insights.trends.selection.unitMonth'
        : trends.granularity === 'week'
          ? 'insights.trends.selection.unitWeek'
          : 'insights.trends.selection.unitDay';
    const count = selectedSlice.points.length;
    return {
      rangeLabel,
      bucketLabel: t('insights.trends.selection.buckets', { count, unit: t(unitKey, { count }) }),
      approvedSum,
      minMedianMs,
      maxMedianMs,
    };
  }, [selectedSlice, t, trends.granularity]);

  const exportCsv = useMemo<CsvExportConfig>(() => {
    const rangeSlug = days === 'all' ? 'all' : `${days}d`;
    const filename = `daily-approvals-${selectedType}-${rangeSlug}.csv`;
    if (selectedType === 'all') {
      return {
        filename,
        headers: ['date', 'approved_total', 'median_delay_ms', 'median_delay', ...BASE_PROJECT_TYPES],
        rows: chartPoints.map((point) => [
          point.day,
          point.approvedCount,
          point.medianMs !== null ? Math.round(point.medianMs) : '',
          point.medianMs !== null ? formatDurationMs(point.medianMs, true) : '',
          ...BASE_PROJECT_TYPES.map((type) => point[type]),
        ]),
      };
    }

    return {
      filename,
      headers: ['date', 'approved_count', 'median_delay_ms', 'median_delay'],
      rows: chartPoints.map((point) => [
        point.day,
        point.approvedCount,
        point.medianMs !== null ? Math.round(point.medianMs) : '',
        point.medianMs !== null ? formatDurationMs(point.medianMs, true) : '',
      ]),
    };
  }, [chartPoints, days, selectedType]);

  function renderPointTooltipCard(point: ChartPoint) {
    const activeTypes = showMultiTypeLines
      ? BASE_PROJECT_TYPES.filter((type) => point[type] > 0).sort((a, b) => point[b] - point[a])
      : [];

    const baseTitle =
      trends.granularity === 'week'
        ? t('insights.trends.weekOf', { date: formatFullDayLabel(point.day) })
        : trends.granularity === 'month'
          ? point.label
          : formatFullDayLabel(point.day);
    const title = `${baseTitle}${point.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}`;

    return (
      <ChartTooltipCard title={title}>
        <ChartTooltipRow
          label={t('insights.approvalTrends.tooltip.median')}
          value={point.medianMs !== null ? formatDurationMs(point.medianMs, true) : '—'}
          color={isMedian ? 'var(--color-medianMs)' : undefined}
          numeric
        />
        <div className="my-1 border-t border-border" />
        <ChartTooltipRow
          label={showMultiTypeLines ? t('categories.all') : t('insights.approvalTrends.tooltip.count')}
          value={formatFullNumber(point.approvedCount)}
          color={showMultiTypeLines ? 'var(--foreground)' : isMedian ? undefined : 'var(--color-approvedCount)'}
          dashed={showMultiTypeLines}
          numeric
        />
        {activeTypes.length > 0 && <div className="my-1 border-t border-border" />}
        {activeTypes.map((type) => (
          <ChartTooltipRow
            key={type}
            label={t(`categories.${type}`)}
            value={formatFullNumber(point[type])}
            color={PROJECT_TYPE_COLORS[type]}
            numeric
          />
        ))}
      </ChartTooltipCard>
    );
  }

  return (
    <section id="approval-trends" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.approvalTrends.heading')}
          </Heading>
          <Text variant="small" muted className="block text-sm">
            {t('insights.approvalTrends.description')}
          </Text>
        </div>
        {!trends.isLoading && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.approvalTrends.total', {
              count: formatCompactNumber(trends.totalApproved),
              type: typeLabel,
              n: (chunk) => <NumberTooltip value={trends.totalApproved}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={setSelectedType} />

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            <Button
              type="button"
              size="xs"
              variant={metric === 'approvedCount' ? 'secondary' : 'ghost'}
              onClick={() => setMetric('approvedCount')}
            >
              {t('insights.approvalTrends.metric.count')}
            </Button>
            <Button
              type="button"
              size="xs"
              variant={metric === 'medianMs' ? 'secondary' : 'ghost'}
              onClick={() => setMetric('medianMs')}
            >
              {t('insights.approvalTrends.metric.median')}
            </Button>
          </div>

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

      {trends.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.approvalTrends.error', { message: trends.error.message })}
        </Text>
      ) : (
        <ChartPanel
          isLoading={trends.isLoading}
          skeletonClassName="h-[260px] w-full rounded-md"
          exportCsv={exportCsv}
          footer={
            <div className="space-y-2">
              <div
                aria-hidden={!showMultiTypeLines && !coveragePoint && !aiPolicyPoint}
                className={cn(
                  'flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground',
                  !showMultiTypeLines && !coveragePoint && !aiPolicyPoint && 'pointer-events-none invisible'
                )}
              >
                {showMultiTypeLines && (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block w-3.5 border-t-2 border-dashed border-foreground"
                        aria-hidden="true"
                      />
                      <span>{t('categories.all')}</span>
                    </span>
                    {BASE_PROJECT_TYPES.map((type) => (
                      <span key={type} className="inline-flex items-center gap-1.5">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: PROJECT_TYPE_COLORS[type] }}
                          aria-hidden="true"
                        />
                        <span>{t(`categories.${type}`)}</span>
                      </span>
                    ))}
                  </>
                )}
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
                  ? t('insights.creationVsApproval.coverageNote', { date: coverageDateLabel, type: typeLabel })
                  : t('insights.approvalTrends.note')}{' '}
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
                <span className="text-muted-foreground">{t('insights.trends.selection.approved')}: </span>
                <span className="font-semibold text-foreground">{formatFullNumber(selectionSummary.approvedSum)}</span>
              </span>
              {selectionSummary.minMedianMs !== null && selectionSummary.maxMedianMs !== null && (
                <span>
                  <span className="text-muted-foreground">{t('insights.trends.selection.medianRange')}: </span>
                  <span className="font-semibold text-foreground">
                    {formatDurationMs(selectionSummary.minMedianMs, true)} –{' '}
                    {formatDurationMs(selectionSummary.maxMedianMs, true)}
                  </span>
                </span>
              )}
            </ChartRangeSelectionBar>
          )}
          <div ref={chartWrapperRef} className={cn('relative', isDragging && 'select-none')}>
            {pinned && (
              <PinnedChartTooltip left={pinned.left} top={pinned.top} onUnpin={clearPinned}>
                {renderPointTooltipCard(pinned.point)}
              </PinnedChartTooltip>
            )}
            <ChartContainer config={APPROVAL_TRENDS_CONFIG} className="h-[260px] w-full">
              {showMultiTypeLines ? (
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
                    width={44}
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
                            trends.granularity === 'day'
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
                    dataKey="approvedCount"
                    stroke="var(--foreground)"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  {BASE_PROJECT_TYPES.map((type) => (
                    <Line
                      key={type}
                      type="monotone"
                      dataKey={type}
                      stroke={PROJECT_TYPE_COLORS[type]}
                      strokeWidth={1.75}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              ) : (
                <AreaChart
                  data={chartPoints}
                  margin={{ top: 22, right: 16, left: 4, bottom: 4 }}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onClick={onChartClick}
                >
                  <defs>
                    <linearGradient id="approvalTrendsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={`var(--color-${metric})`} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={`var(--color-${metric})`} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} minTickGap={24} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={isMedian ? 56 : 44}
                    tick={CHART_AXIS_TICK}
                    tickFormatter={(value) =>
                      isMedian ? formatDurationMs(Number(value), true) : formatCompactNumber(Number(value))
                    }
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
                            trends.granularity === 'day'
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
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke={`var(--color-${metric})`}
                    strokeWidth={2}
                    fill="url(#approvalTrendsFill)"
                    connectNulls={isMedian}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              )}
            </ChartContainer>
          </div>
        </ChartPanel>
      )}
    </section>
  );
}
