import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, ChartPanel } from '@/components/charts/chart-panel';
import { ChartTooltipCard, ChartTooltipRow } from '@/components/charts/chart-tooltip';
import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { useMinecraftMajorReleases } from '@/hooks/modrinth/useVersionSupport';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatFullNumber, formatRelativeTime } from '@/lib/format';
import { isVersionInRelease } from '@/lib/version-support';

import { DownloadRangeSelect } from './download-range-select';
import {
  applyDownloadRange,
  DOWNLOAD_RANGES,
  type DownloadRange,
  isDownloadRangeAvailable,
} from './download-rank-range';
import type { BuildTrendPoint, ProjectVersionAnalytics } from './project-analytics';

const DOWNLOADS_CHART_CONFIG = {
  totalDownloads: {
    label: 'Downloads',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

interface ProjectBuildDownloadsChartProps {
  analytics: ProjectVersionAnalytics;
  isLoading: boolean;
  nowMs?: number;
}

interface VersionAxisTickPayload {
  value?: string;
}

interface VersionAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: VersionAxisTickPayload;
}

export function ProjectBuildDownloadsChart({ analytics, isLoading, nowMs }: ProjectBuildDownloadsChartProps) {
  const { t } = useT();
  const [range, setRange] = useState<DownloadRange>('top5');
  const majorReleases = useMinecraftMajorReleases(Number.POSITIVE_INFINITY);

  const filteredTrend = useMemo(() => {
    if (majorReleases.releases.length === 0) {
      return [];
    }
    return analytics.buildTrend.filter((point) =>
      point.gameVersions.some((version) =>
        majorReleases.releases.some((release) => isVersionInRelease(version, release))
      )
    );
  }, [analytics.buildTrend, majorReleases.releases]);

  const chartLoading = isLoading || majorReleases.isLoading;

  if (filteredTrend.length < 2) {
    return (
      <section className="space-y-4">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.buildDownloads.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('project.buildDownloads.subtitle')}
          </Text>
        </div>
        <ChartPanel isLoading={chartLoading} skeletonClassName="h-[260px] w-full rounded-md">
          <Text variant="small" muted className="text-sm">
            {t('project.buildDownloads.empty')}
          </Text>
        </ChartPanel>
      </section>
    );
  }

  const rangeOptions = DOWNLOAD_RANGES.filter((value) => isDownloadRangeAvailable(value, filteredTrend.length));
  const effectiveRange: DownloadRange = rangeOptions.includes(range) ? range : 'all';
  const trendData = applyDownloadRange(filteredTrend, effectiveRange, (point) => point.totalDownloads);
  const mcSummaryByVersion = new Map(trendData.map((point) => [point.versionNumber, point.mcSummary]));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.buildDownloads.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('project.buildDownloads.subtitle')}
          </Text>
        </div>
        <DownloadRangeSelect
          value={effectiveRange}
          options={rangeOptions}
          onChange={setRange}
          label={t('project.buildDownloads.selectLabel')}
          ariaLabel={t('project.buildDownloads.rangeAria')}
        />
      </div>

      <ChartPanel>
        <ChartContainer config={DOWNLOADS_CHART_CONFIG} className="h-[260px] w-full">
          <BarChart data={trendData} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="versionNumber"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
              height={44}
              tick={(tickProps: VersionAxisTickProps) => {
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

                const point = payload[0]?.payload as BuildTrendPoint | undefined;
                if (!point) {
                  return null;
                }

                return (
                  <ChartTooltipCard
                    title={point.versionNumber}
                    subtitle={point.mcVersions ? `(${point.mcVersions})` : null}
                  >
                    <ChartTooltipRow
                      label={t('label.downloads')}
                      value={formatFullNumber(point.totalDownloads)}
                      numeric
                    />
                    <ChartTooltipRow
                      label={t('project.buildDownloads.tooltip.published')}
                      value={formatDate(point.datePublished)}
                    />
                    <ChartTooltipRow
                      label={t('project.buildDownloads.tooltip.age')}
                      value={formatRelativeTime(point.datePublished, nowMs)}
                    />
                    {point.loaders.length > 0 ? (
                      <ChartTooltipRow
                        label={t('project.buildDownloads.tooltip.loaders')}
                        value={point.loaders.map(getPlatformLabel).join(', ')}
                      />
                    ) : null}
                  </ChartTooltipCard>
                );
              }}
            />
            <Bar
              dataKey="totalDownloads"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </ChartPanel>
    </section>
  );
}
