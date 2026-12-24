'use client';

import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_TOOLTIP_CURSOR } from '@/components/charts/chart-panel';
import type { ChartHighlightBounds } from '@/components/charts/chart-range-selection';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { MILESTONE_LINE_COLOR, MilestoneLabel } from '@/components/charts/milestone-label';
import type { ChartClickState } from '@/components/charts/pinned-chart-tooltip';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import type { DailyApprovalTrendPoint, TrendGranularity } from '@/db/types';
import { formatFullUtcDate } from '@/features/insights/shared/trend-controls';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDurationMs, formatFullNumber } from '@/lib/format';

import { PROJECT_TYPE_COLORS } from '../project-type-colors';

export type ApprovalTrendMetric = 'approvedCount' | 'medianMs';

export interface ApprovalTrendChartPoint extends DailyApprovalTrendPoint {
  label: string;
  isCurrent: boolean;
  mod: number;
  modpack: number;
  resourcepack: number;
  shader: number;
  plugin: number;
  datapack: number;
}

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

interface ApprovalTrendTooltipCardProps {
  point: ApprovalTrendChartPoint;
  granularity: TrendGranularity;
  metric: ApprovalTrendMetric;
  showMultiTypeLines: boolean;
}

export function ApprovalTrendTooltipCard({
  point,
  granularity,
  metric,
  showMultiTypeLines,
}: ApprovalTrendTooltipCardProps) {
  const { t } = useT();
  const isMedian = metric === 'medianMs';
  const activeTypes = showMultiTypeLines
    ? BASE_PROJECT_TYPES.filter((type) => point[type] > 0).sort((a, b) => point[b] - point[a])
    : [];

  const baseTitle =
    granularity === 'week'
      ? t('insights.trends.weekOf', { date: formatFullUtcDate(point.day) })
      : granularity === 'month'
        ? point.label
        : formatFullUtcDate(point.day);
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

interface ApprovalTrendsChartProps {
  chartPoints: ApprovalTrendChartPoint[];
  granularity: TrendGranularity;
  metric: ApprovalTrendMetric;
  showMultiTypeLines: boolean;
  coveragePoint: ApprovalTrendChartPoint | null;
  aiPolicyPoint: ApprovalTrendChartPoint | null;
  highlightBounds: ChartHighlightBounds | null;
  pinnedLabel: string | null;
  onMouseDown: (state: ChartClickState | null) => void;
  onMouseMove: (state: ChartClickState | null) => void;
  onClick: (state: ChartClickState | null) => void;
}

export function ApprovalTrendsChart({
  chartPoints,
  granularity,
  metric,
  showMultiTypeLines,
  coveragePoint,
  aiPolicyPoint,
  highlightBounds,
  pinnedLabel,
  onMouseDown,
  onMouseMove,
  onClick,
}: ApprovalTrendsChartProps) {
  const { t } = useT();
  const isMedian = metric === 'medianMs';

  const referenceElements = (
    <>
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
                granularity === 'day' ? 'insights.milestones.aiPolicyExactDate' : 'insights.milestones.aiPolicyDate'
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
      {pinnedLabel && (
        <ReferenceLine x={pinnedLabel} stroke="var(--foreground)" strokeDasharray="4 4" strokeOpacity={0.7} />
      )}
    </>
  );

  const tooltipElement = (
    <ChartTooltip
      cursor={CHART_TOOLTIP_CURSOR}
      content={({ active, payload }) => {
        if (!active || !payload?.length) {
          return null;
        }
        const point = payload[0]?.payload as ApprovalTrendChartPoint | undefined;
        return point ? (
          <ApprovalTrendTooltipCard
            point={point}
            granularity={granularity}
            metric={metric}
            showMultiTypeLines={showMultiTypeLines}
          />
        ) : null;
      }}
    />
  );

  return (
    <ChartContainer config={APPROVAL_TRENDS_CONFIG} className="h-[260px] w-full">
      {showMultiTypeLines ? (
        <LineChart
          data={chartPoints}
          margin={{ top: 22, right: 16, left: 4, bottom: 4 }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onClick={onClick}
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
          {referenceElements}
          {tooltipElement}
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
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onClick={onClick}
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
          {referenceElements}
          {tooltipElement}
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
  );
}
