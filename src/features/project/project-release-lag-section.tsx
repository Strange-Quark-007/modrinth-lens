'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';

import {
  CHART_AXIS_TICK,
  CHART_LABEL_LIST_CLASS,
  CHART_TOOLTIP_CURSOR,
  ChartPanel,
} from '@/components/charts/chart-panel';
import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMinecraftMajorReleases } from '@/hooks/modrinth/useVersionSupport';
import { type TranslationFunction, useT } from '@/i18n/utils';
import { formatDate, formatMonthYear } from '@/lib/format';
import type { Project, Version } from '@/types/modrinth';

import { computeProjectReleaseLag, getProjectStartMs, type ReleaseLagTrack } from './project-release-lag';
import { VERSION_RANGES, type VersionRange } from './version-range';

const DAY_MS = 24 * 60 * 60 * 1000;

interface ProjectReleaseLagSectionProps {
  project?: Project | null;
  versions: Version[];
  isLoading: boolean;
}

interface ReleaseAxisTickPayload {
  value?: string;
}

interface ReleaseAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: ReleaseAxisTickPayload;
}

interface ReleaseLagChartRow extends ReleaseLagTrack {
  range: [number, number];
  summary: string;
}

function getStatusLabel(track: ReleaseLagTrack | undefined, t: TranslationFunction): string | null {
  if (track?.status === 'pending') {
    return t('project.releaseLag.pending');
  }
  if (track?.status === 'unsupported') {
    return t('project.releaseLag.notSupported');
  }
  return null;
}

function getLagColor(lagDays: number | null): string {
  if (lagDays === null) {
    return 'var(--muted-foreground)';
  }
  if (lagDays === 0) {
    return 'var(--chart-1)';
  }
  if (lagDays <= 7) {
    return 'var(--chart-2)';
  }
  if (lagDays <= 30) {
    return 'var(--chart-3)';
  }
  return 'var(--chart-5)';
}

function ReleaseLagShape(props: BarShapeProps) {
  const row = props.payload as ReleaseLagChartRow | undefined;
  if (!row) {
    return null;
  }

  const { x, y, width, height } = props;
  const centerY = y + height / 2;
  const color = getLagColor(row.lagDays);
  const isSupported = row.status === 'supported';

  return (
    <g>
      <line
        x1={x}
        x2={x + width}
        y1={centerY}
        y2={centerY}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={isSupported ? undefined : '4 4'}
        opacity={isSupported ? 0.65 : 0.4}
      />
      <circle
        cx={x}
        cy={centerY}
        r={4}
        fill="var(--background)"
        stroke={isSupported ? color : 'var(--muted-foreground)'}
        strokeWidth={2}
      />
      {isSupported ? <circle cx={x + width} cy={centerY} r={5} fill={color} /> : null}
    </g>
  );
}

export function ProjectReleaseLagSection({ project, versions, isLoading }: ProjectReleaseLagSectionProps) {
  const { t } = useT();
  const [range, setRange] = useState<VersionRange>('5');
  const majorReleases = useMinecraftMajorReleases(Number.POSITIVE_INFINITY);

  const fullLag = useMemo(
    () =>
      project
        ? computeProjectReleaseLag({
            project,
            versions,
            releases: majorReleases.releases,
          })
        : null,
    [project, versions, majorReleases.releases]
  );

  const availableCount = fullLag?.tracks.length ?? 0;
  const rangeOptions = VERSION_RANGES.filter((value) => value === 'all' || Number(value) < availableCount);
  const effectiveRange: VersionRange = rangeOptions.includes(range) ? range : 'all';
  const releaseCount = effectiveRange === 'all' ? majorReleases.releases.length : Number(effectiveRange);

  const lag = useMemo(
    () =>
      project
        ? computeProjectReleaseLag({
            project,
            versions,
            releases: majorReleases.releases.slice(0, releaseCount),
          })
        : null,
    [project, versions, majorReleases.releases, releaseCount]
  );

  const isChartLoading = isLoading || majorReleases.isLoading;

  const projectStartMs = project ? getProjectStartMs(project, versions) : null;
  const matchedReleases = majorReleases.releases.filter((release) =>
    versions.some((version) => (version.game_versions ?? []).includes(release.version))
  );
  const hasPreCreationMatch =
    projectStartMs !== null &&
    matchedReleases.length > 0 &&
    matchedReleases.every((release) => {
      const releaseMs = Date.parse(release.date);
      return !Number.isNaN(releaseMs) && releaseMs < projectStartMs;
    });
  const emptyMessage = hasPreCreationMatch ? t('project.releaseLag.emptyPreCreation') : t('project.releaseLag.empty');

  const tracks = lag?.tracks ?? [];
  const rows: ReleaseLagChartRow[] = tracks
    .map((track) => {
      const releaseMs = Date.parse(track.releaseDate);
      const buildMs = track.firstBuildDate ? Date.parse(track.firstBuildDate) : Number.NaN;
      const endMs = track.status === 'supported' && !Number.isNaN(buildMs) ? Math.max(releaseMs, buildMs) : releaseMs;

      return {
        ...track,
        range: [releaseMs, endMs] as [number, number],
        summary:
          track.status === 'supported' && track.lagDays !== null
            ? track.lagDays === 0
              ? t('project.releaseLag.sameDayBar')
              : t('project.releaseLag.lagBar', { days: track.lagDays })
            : '',
      };
    })
    .filter((row) => Number.isFinite(row.range[0]));

  const minMs = rows.length > 0 ? Math.min(...rows.map((row) => row.range[0])) : 0;
  const maxMs = rows.length > 0 ? Math.max(...rows.map((row) => row.range[1])) : 1;
  const paddingMs = Math.max((maxMs - minMs) * 0.04, DAY_MS);
  const domain: [number, number] = [minMs - paddingMs, maxMs + paddingMs];

  const chartConfig = {
    range: {
      label: t('project.releaseLag.chartLabel'),
      color: 'var(--chart-1)',
    },
  } satisfies ChartConfig;

  const chartHeight = Math.max(180, rows.length * 46 + 32);

  const rangeItems = rangeOptions.map((value) => ({
    value,
    label:
      value === 'all' ? t('project.releaseLag.rangeAll') : t('project.releaseLag.rangeCount', { count: Number(value) }),
  }));

  const pill =
    lag && lag.supportedCount > 0 ? (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-(--chart-1)" />
        {lag.allSameDay
          ? t('project.releaseLag.sameDayPill')
          : t('project.releaseLag.medianPill', { days: lag.medianLagDays ?? 0 })}
      </span>
    ) : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.releaseLag.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('project.releaseLag.subtitle')}
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pill}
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
              <SelectTrigger size="sm" aria-label={t('project.releaseLag.rangeAria')} className="h-7 text-xs">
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
      </div>

      <ChartPanel
        isLoading={isChartLoading}
        skeletonClassName="h-[240px] w-full rounded-md"
        footer={
          isChartLoading || !lag ? undefined : (
            <p className="text-xs text-muted-foreground">{t('project.releaseLag.legend')}</p>
          )
        }
      >
        {lag ? (
          <ChartContainer config={chartConfig} style={{ height: chartHeight }} className="w-full">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 64, left: 8, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid horizontal={false} />
              <YAxis
                dataKey="version"
                type="category"
                tickLine={false}
                axisLine={false}
                width={92}
                tick={(tickProps: ReleaseAxisTickProps) => {
                  const tx = Number(tickProps.x ?? 0);
                  const ty = Number(tickProps.y ?? 0);
                  const versionLabel = String(tickProps.payload?.value ?? '');
                  const track = tracks.find((item) => item.version === versionLabel);
                  const statusLabel = getStatusLabel(track, t);

                  return (
                    <g transform={`translate(${tx},${ty})`}>
                      <text x={0} y={0} textAnchor="end">
                        <tspan x={0} dy={statusLabel ? -2 : 4} fontSize={12} className="fill-foreground">
                          {versionLabel}
                        </tspan>
                        {statusLabel ? (
                          <tspan x={0} dy={13} fontSize={10} className="fill-muted-foreground">
                            {statusLabel}
                          </tspan>
                        ) : null}
                      </text>
                    </g>
                  );
                }}
              />
              <XAxis
                type="number"
                domain={domain}
                tickLine={false}
                axisLine={false}
                height={24}
                minTickGap={32}
                tick={CHART_AXIS_TICK}
                tickFormatter={(value) => formatMonthYear(new Date(Number(value)).toISOString())}
              />
              <ChartTooltip
                cursor={CHART_TOOLTIP_CURSOR}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) {
                    return null;
                  }

                  const track = payload[0]?.payload as ReleaseLagTrack | undefined;
                  if (!track) {
                    return null;
                  }

                  const statusLabel = getStatusLabel(track, t);

                  return (
                    <div className="grid min-w-44 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                      <div className="flex items-center justify-between gap-3">
                        <Text variant="inherit" className="font-medium">
                          {t('project.releaseLag.tooltip.title', { version: track.version })}
                        </Text>
                        {statusLabel ? (
                          <span className="text-muted-foreground">{statusLabel}</span>
                        ) : track.lagDays !== null ? (
                          <Text variant="inherit" className="font-mono font-medium tabular-nums">
                            {t('project.releaseLag.lagBar', { days: track.lagDays })}
                          </Text>
                        ) : null}
                      </div>
                      <div className="grid gap-1 text-muted-foreground">
                        <Text variant="inherit">
                          {t('project.releaseLag.tooltip.release', { date: formatDate(track.releaseDate) })}
                        </Text>
                        {track.status === 'supported' ? (
                          <>
                            <Text variant="inherit">
                              {t('project.releaseLag.tooltip.firstVersion', {
                                version: track.firstVersionName ?? '—',
                              })}
                            </Text>
                            <Text variant="inherit">
                              {t('project.releaseLag.tooltip.loaders', {
                                loaders: track.loaders.map(getPlatformLabel).join(', ') || '—',
                              })}
                            </Text>
                            <Text variant="inherit">
                              {t('project.releaseLag.tooltip.firstBuild', {
                                date: formatDate(track.firstBuildDate),
                              })}
                            </Text>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="range" barSize={22} shape={ReleaseLagShape} isAnimationActive={false}>
                <LabelList dataKey="summary" position="right" offset={8} className={CHART_LABEL_LIST_CLASS} />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <Text variant="small" muted className="text-sm">
            {emptyMessage}
          </Text>
        )}
      </ChartPanel>
    </section>
  );
}
