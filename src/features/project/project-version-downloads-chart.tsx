import { Bar, BarChart, CartesianGrid, ReferenceArea, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, ChartPanel } from '@/components/charts/chart-panel';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatFullNumber } from '@/lib/format';

import type { GroupedVersionDownloadsRow, ProjectVersionAnalytics } from './project-analytics';

const FALLBACK_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

function getLoaderSeriesLabel(loaderKey: string): string {
  if (loaderKey === 'other') {
    return 'Other';
  }
  return loaderKey.split('+').map(getPlatformLabel).join(' + ');
}

function getLoaderSeriesColor(loaderKey: string, idx: number): string {
  const firstLoader = loaderKey.split('+')[0] ?? loaderKey;
  return getPlatformColor(firstLoader) ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

interface ProjectVersionDownloadsChartProps {
  analytics: ProjectVersionAnalytics;
  isLoading: boolean;
}

interface VersionAxisTickPayload {
  value?: string;
}

interface VersionAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: VersionAxisTickPayload;
}

export function ProjectVersionDownloadsChart({ analytics, isLoading }: ProjectVersionDownloadsChartProps) {
  const { t } = useT();
  const loaderSeries = analytics.loaderKeys.map((key, idx) => ({
    key,
    label: getLoaderSeriesLabel(key),
    color: getLoaderSeriesColor(key, idx),
  }));

  const versionChartConfig: ChartConfig = Object.fromEntries(
    loaderSeries.map((series) => [
      series.key,
      {
        label: series.label,
        color: series.color,
      },
    ])
  );

  const hasVersionChart = analytics.groupedVersionDownloads.length >= 2 || loaderSeries.length > 1;

  if (!hasVersionChart || analytics.groupedVersionDownloads.length === 0) {
    return (
      <section className="space-y-4">
        <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
          {t('project.downloadsByVersion.heading')}
        </Heading>
        <ChartPanel isLoading={isLoading} skeletonClassName="h-[260px] w-full rounded-md">
          <Text variant="small" muted className="text-sm">
            {t('project.downloadsByVersion.empty')}
          </Text>
        </ChartPanel>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
          {t('project.downloadsByVersion.heading')}
        </Heading>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {loaderSeries.map((series) => (
            <span key={series.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                style={{ backgroundColor: series.color }}
                className="size-2.5 shrink-0 rounded-full"
              />
              <span className="text-muted-foreground">{series.label}</span>
            </span>
          ))}
        </div>
      </div>

      <ChartPanel>
        <ChartContainer
          config={versionChartConfig}
          className="h-[260px] w-full [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-foreground/18"
        >
          <BarChart
            data={analytics.groupedVersionDownloads}
            barCategoryGap="24%"
            barGap={4}
            margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
          >
            {analytics.groupedVersionDownloads.map((row, idx) =>
              idx % 2 === 1 ? (
                <ReferenceArea
                  key={row.versionNumber}
                  x1={row.versionNumber}
                  x2={row.versionNumber}
                  fill="var(--foreground)"
                  fillOpacity={0.07}
                  strokeOpacity={0}
                />
              ) : null
            )}
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="versionNumber"
              tickLine={false}
              axisLine={false}
              interval={0}
              height={44}
              tick={(tickProps: VersionAxisTickProps) => {
                const tx = Number(tickProps.x ?? 0);
                const ty = Number(tickProps.y ?? 0);
                const versionLabel = String(tickProps.payload?.value ?? '');
                const row = analytics.groupedVersionDownloads.find((item) => item.versionNumber === versionLabel);
                const mcSummary = row?.mcSummary ?? '';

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
                const entries = (payload ?? []).filter((item) => item.type !== 'none' && item.value !== null);
                if (!active || entries.length === 0) {
                  return null;
                }

                const row = entries[0]?.payload as GroupedVersionDownloadsRow | undefined;
                const total = entries.reduce((sum, item) => sum + Number(item.value ?? 0), 0);

                return (
                  <div className="grid min-w-36 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                    {row?.versionNumber && (
                      <div className="font-medium">
                        {row.versionNumber}
                        {row.mcVersions ? (
                          <Text variant="inherit" muted className="block">
                            ({row.mcVersions})
                          </Text>
                        ) : null}
                      </div>
                    )}
                    <div className="grid gap-1.5">
                      {entries.map((item) => {
                        const key = String(item.dataKey ?? item.name ?? 'value');
                        const itemLabel = versionChartConfig[key]?.label ?? item.name ?? key;
                        const indicatorColor = item.color ?? versionChartConfig[key]?.color;
                        return (
                          <div key={key} className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                style={{ backgroundColor: indicatorColor }}
                              />
                              {itemLabel}
                            </span>
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {formatFullNumber(Number(item.value ?? 0))}
                            </span>
                          </div>
                        );
                      })}
                      <div className="flex items-center justify-between gap-4 border-t border-border/50 pt-1.5">
                        <span className="font-medium text-muted-foreground">Total</span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {formatFullNumber(total)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            {loaderSeries.map((series) => (
              <Bar key={series.key} dataKey={series.key} fill={series.color} radius={[4, 4, 0, 0]} maxBarSize={36} />
            ))}
          </BarChart>
        </ChartContainer>
      </ChartPanel>
    </section>
  );
}
