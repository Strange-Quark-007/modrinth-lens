'use client';

import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, ChartPanel } from '@/components/charts/chart-panel';
import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMinecraftMajorReleases } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatFullNumber } from '@/lib/format';

import type { ProjectVersionAnalytics, VersionDownloadsTrendPoint } from './project-analytics';
import { VERSION_RANGES, type VersionRange } from './version-range';

interface ProjectDownloadsTrendChartProps {
  analytics: ProjectVersionAnalytics;
  isLoading: boolean;
}

interface TrendAxisTickPayload {
  value?: string;
}

interface TrendAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: TrendAxisTickPayload;
}

const TREND_CHART_CONFIG = {
  totalDownloads: {
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export function ProjectDownloadsTrendChart({ analytics, isLoading }: ProjectDownloadsTrendChartProps) {
  const { t } = useT();
  const [range, setRange] = useState<VersionRange>('5');
  const majorReleases = useMinecraftMajorReleases(Number.POSITIVE_INFINITY);

  const filteredTrend = useMemo(() => {
    const majorVersions = new Set(majorReleases.releases.map((release) => release.version));
    if (majorVersions.size === 0) {
      return [];
    }
    return analytics.versionTrend.filter((point) => point.gameVersions.some((version) => majorVersions.has(version)));
  }, [analytics.versionTrend, majorReleases.releases]);

  if (filteredTrend.length < 2) {
    return (
      <section className="space-y-4">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.downloadsTrend.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('project.downloadsTrend.subtitle')}
          </Text>
        </div>
        <ChartPanel isLoading={isLoading || majorReleases.isLoading} skeletonClassName="h-[260px] w-full rounded-md">
          <Text variant="small" muted className="text-sm">
            {t('project.downloadsTrend.empty')}
          </Text>
        </ChartPanel>
      </section>
    );
  }

  const availableCount = filteredTrend.length;
  const rangeOptions = VERSION_RANGES.filter((value) => value === 'all' || Number(value) < availableCount);
  const effectiveRange: VersionRange = rangeOptions.includes(range) ? range : 'all';
  const rangeCount = effectiveRange === 'all' ? availableCount : Number(effectiveRange);
  const trendData = filteredTrend.slice(Math.max(0, availableCount - rangeCount));
  const mcSummaryByVersion = new Map(trendData.map((point) => [point.versionNumber, point.mcSummary]));
  const rangeItems = rangeOptions.map((value) => ({
    value,
    label:
      value === 'all'
        ? t('project.downloadsTrend.rangeAll')
        : t('project.downloadsTrend.rangeCount', { count: Number(value) }),
  }));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.downloadsTrend.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('project.downloadsTrend.subtitle')}
          </Text>
        </div>
        {rangeOptions.length > 1 ? (
          <Select
            modal={false}
            value={effectiveRange}
            items={rangeItems}
            onValueChange={(value) => {
              if (value) {
                setRange(value as VersionRange);
              }
            }}
          >
            <SelectTrigger size="sm" aria-label={t('project.downloadsTrend.rangeAria')} className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
              {rangeItems.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      <ChartPanel>
        <ChartContainer config={TREND_CHART_CONFIG} className="h-[260px] w-full">
          <LineChart data={trendData} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="versionNumber"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
              height={44}
              tick={(tickProps: TrendAxisTickProps) => {
                const tx = Number(tickProps.x ?? 0);
                const ty = Number(tickProps.y ?? 0);
                const versionLabel = String(tickProps.payload?.value ?? '');
                const mcSummary = mcSummaryByVersion.get(versionLabel);

                return (
                  <g transform={`translate(${tx},${ty})`}>
                    <text x={0} y={0} textAnchor="middle">
                      <tspan x={0} dy={14} fontSize={12}>
                        {versionLabel}
                      </tspan>
                      {mcSummary ? (
                        <tspan x={0} dy={15} fontSize={11} className="fill-muted-foreground">
                          ({mcSummary})
                        </tspan>
                      ) : null}
                    </text>
                  </g>
                );
              }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={52}
              tick={CHART_AXIS_TICK}
              tickFormatter={(value) => formatCompactNumber(Number(value))}
            />
            <ChartTooltip
              cursor={true}
              content={({ active, payload }) => {
                if (!active || !payload?.length) {
                  return null;
                }

                const point = payload[0]?.payload as VersionDownloadsTrendPoint | undefined;
                if (!point) {
                  return null;
                }

                return (
                  <div className="grid min-w-44 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                    <div className="font-medium">
                      {point.versionNumber}
                      {point.mcVersions ? (
                        <Text variant="inherit" muted className="block">
                          ({point.mcVersions})
                        </Text>
                      ) : null}
                    </div>
                    <div className="grid gap-1">
                      <div className="flex items-center gap-2">
                        <Text variant="inherit" className="text-muted-foreground">
                          {t('project.downloadsTrend.tooltip.downloads')}
                        </Text>
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {formatFullNumber(point.totalDownloads)}
                        </span>
                      </div>
                      <div className="grid gap-1 text-muted-foreground">
                        <Text variant="inherit">
                          {t('project.downloadsTrend.tooltip.published', {
                            date: formatDate(point.datePublished),
                          })}
                        </Text>
                        {point.loaders.length > 0 ? (
                          <Text variant="inherit">
                            {t('project.downloadsTrend.tooltip.loaders', {
                              loaders: point.loaders.map(getPlatformLabel).join(', '),
                            })}
                          </Text>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Line
              type="monotone"
              dataKey="totalDownloads"
              stroke="var(--chart-1)"
              strokeWidth={2}
              dot={trendData.length <= 25 ? { r: 2 } : false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ChartContainer>
      </ChartPanel>
    </section>
  );
}
