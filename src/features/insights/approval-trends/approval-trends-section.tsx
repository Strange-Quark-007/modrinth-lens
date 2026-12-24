'use client';

import { cn } from 'cn';
import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { ChartRangeSelectionBar, useChartRangeSelection } from '@/components/charts/chart-range-selection';
import { MILESTONE_LINE_COLOR } from '@/components/charts/milestone-label';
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
import {
  formatFullUtcDate,
  formatTrendBucketLabel,
  getAiPolicyTargetDate,
  TrendRangeControls,
  useTrendRangeState,
} from '@/features/insights/shared/trend-controls';
import { BASE_PROJECT_TYPES, PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import { useInsightsApprovalTrends } from '@/hooks/modrinth/useInsightsApi';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatDurationMs, formatFullNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

import { PROJECT_TYPE_COLORS } from '../project-type-colors';

import {
  type ApprovalTrendChartPoint,
  type ApprovalTrendMetric,
  ApprovalTrendsChart,
  ApprovalTrendTooltipCard,
} from './approval-trends-chart';

export function ApprovalTrendsSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const { days, granularity, updateDays, updateGranularity } = useTrendRangeState(30);
  const [metric, setMetric] = useState<ApprovalTrendMetric>('approvedCount');

  const trends = useInsightsApprovalTrends(selectedType, days, granularity);

  const chartPoints = useMemo<ApprovalTrendChartPoint[]>(
    () =>
      trends.points.map((point, index) => ({
        ...point,
        label: formatTrendBucketLabel(point.day, trends.granularity),
        isCurrent: index === trends.points.length - 1,
        mod: point.byType?.mod ?? 0,
        modpack: point.byType?.modpack ?? 0,
        resourcepack: point.byType?.resourcepack ?? 0,
        shader: point.byType?.shader ?? 0,
        plugin: point.byType?.plugin ?? 0,
        datapack: point.byType?.datapack ?? 0,
      })),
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
  const showMultiTypeLines = selectedType === 'all' && metric === 'approvedCount';
  const coveragePoint = trends.coverageBucket
    ? (chartPoints.find((point) => point.day === trends.coverageBucket) ?? null)
    : null;
  const coverageDateLabel = trends.coverageStart ? formatFullUtcDate(trends.coverageStart) : null;
  const aiPolicyPoint = useMemo(() => {
    const targetDay = getAiPolicyTargetDate(trends.granularity);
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
        : `${formatFullUtcDate(first.day)} – ${formatFullUtcDate(last.day)}`;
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

          <TrendRangeControls
            days={days}
            granularity={granularity}
            onDaysChange={(nextDays) => {
              updateDays(nextDays);
              clearSelection();
            }}
            onGranularityChange={(nextGranularity) => {
              updateGranularity(nextGranularity);
              clearSelection();
            }}
          />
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
                <ApprovalTrendTooltipCard
                  point={pinned.point}
                  granularity={trends.granularity}
                  metric={metric}
                  showMultiTypeLines={showMultiTypeLines}
                />
              </PinnedChartTooltip>
            )}
            <ApprovalTrendsChart
              chartPoints={chartPoints}
              granularity={trends.granularity}
              metric={metric}
              showMultiTypeLines={showMultiTypeLines}
              coveragePoint={coveragePoint}
              aiPolicyPoint={aiPolicyPoint}
              highlightBounds={highlightBounds}
              pinnedLabel={pinned?.label ?? null}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onClick={onChartClick}
            />
          </div>
        </ChartPanel>
      )}
    </section>
  );
}
