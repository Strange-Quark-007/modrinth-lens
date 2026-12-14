'use client';

import { AlertTriangle, Info } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceArea, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, ChartPanel } from '@/components/charts/chart-panel';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { InsightCard } from '@/components/insights/insight-card';
import { buildTimelineSteps } from '@/components/project/timeline-modal/build-timeline-steps';
import { calculateProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { TimelineDisclaimer } from '@/components/project/timeline-modal/timeline-disclaimer';
import { TimelineStepper } from '@/components/project/timeline-modal/timeline-stepper';
import { TimelineSummaryCards } from '@/components/project/timeline-modal/timeline-summary-cards';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { type ChartConfig, ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useModrinthProject,
  useModrinthProjectMembers,
  useModrinthProjectVersions,
} from '@/hooks/modrinth/useProjects';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatRelativeTime } from '@/lib/format';
import { getLatestGameVersion } from '@/lib/version-support';

import { computeProjectVersionAnalytics } from './project-analytics';
import { ProjectHeader } from './project-header';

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

export function ProjectPage() {
  const params = useParams<{ slug?: string }>();
  const slug = params.slug ? decodeURIComponent(params.slug) : '';
  const { t, richT } = useT();
  const nowMs = useNowMs();

  const projectQuery = useModrinthProject(slug);
  const project = projectQuery.data;
  const versionsQuery = useModrinthProjectVersions(slug, Boolean(slug));
  const membersQuery = useModrinthProjectMembers(slug, Boolean(slug));

  const timeline = useMemo(
    () => (project ? calculateProjectTimeline(project, versionsQuery.data ?? []) : null),
    [project, versionsQuery.data]
  );

  const analytics = useMemo(() => computeProjectVersionAnalytics(versionsQuery.data ?? []), [versionsQuery.data]);

  const steps = useMemo(
    () => (project && timeline ? buildTimelineSteps({ project, timeline, t, richT }) : []),
    [project, timeline, t, richT]
  );

  const isLoading = projectQuery.isLoading;
  const isVersionsLoading = versionsQuery.isLoading;
  const latestGameVersion = project ? getLatestGameVersion(project.game_versions) : null;
  const topVersion = analytics.mostDownloadedVersion;

  const licenseLabel = project?.license?.id
    ? project.license.id === 'LicenseRef-All-Rights-Reserved'
      ? 'ARR'
      : project.license.id.replace(/^LicenseRef-/, '')
    : '—';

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

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      {projectQuery.error && (
        <Text
          as="p"
          variant="small"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-destructive"
        >
          {t('project.error', { message: projectQuery.error.message })}
        </Text>
      )}

      <ProjectHeader slug={slug} project={project} members={membersQuery.data} isLoading={isLoading} />

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InsightCard
          label={t('project.stats.versions.label')}
          value={formatCompactNumber(project?.versions.length ?? analytics.totalVersions)}
          sublabel={t('project.stats.versions.sublabel', {
            releases: analytics.releaseCount,
            betas: analytics.betaCount + analytics.alphaCount,
          })}
          isLoading={isLoading || isVersionsLoading}
        />
        <InsightCard
          label={t('project.stats.topVersion.label')}
          value={topVersion ? formatCompactNumber(topVersion.downloads) : '—'}
          valueCaption={topVersion ? t('project.stats.topVersion.downloads') : undefined}
          sublabel={topVersion ? topVersion.versionNumber : '—'}
          meta={topVersion?.mcSummary ?? undefined}
          isLoading={isLoading || isVersionsLoading}
        />
        <InsightCard
          label={t('project.stats.mcSupport.label')}
          value={latestGameVersion ?? '—'}
          sublabel={t('project.stats.mcSupport.sublabel', { count: project?.game_versions.length ?? 0 })}
          isLoading={isLoading}
        />
        <InsightCard
          label={t('project.stats.updated.label')}
          value={project?.updated ? formatRelativeTime(project.updated, nowMs) : '—'}
          sublabel={project?.updated ? formatDate(project.updated) : '—'}
          meta={licenseLabel}
          isLoading={isLoading}
        />
      </dl>

      <section className="space-y-4">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-xl font-semibold">
            {t('project.timeline.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('timeline.subtitle')}
          </Text>
        </div>

        {isLoading || isVersionsLoading ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-22 rounded-lg" />
              ))}
            </div>
            <Skeleton className="h-44 w-full rounded-lg" />
          </div>
        ) : versionsQuery.error ? (
          <Text
            as="p"
            variant="small"
            className="rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-destructive"
          >
            {t('timeline.error', { message: versionsQuery.error.message })}
          </Text>
        ) : project && timeline ? (
          <div className="space-y-4">
            <TimelineSummaryCards
              emptyDraftMs={timeline.emptyDraftMs}
              uploadToApprovalMs={timeline.uploadToApprovalMs}
              totalAgeMs={timeline.totalAgeMs}
            />

            {timeline.deletedInitialVersion && timeline.earliestVersionLabel && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {richT('timeline.deletedFirstNote', {
                    version: timeline.earliestVersionLabel,
                    classNames: { code: 'rounded bg-amber-500/15 px-1 py-0.5 font-mono text-xs' },
                  })}
                </span>
              </div>
            )}

            {timeline.versionCount === 0 && (
              <Text variant="small" muted className="block text-sm">
                {t('timeline.noVersions')}
              </Text>
            )}

            <TimelineStepper steps={steps} />

            {!project.approved && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{t('timeline.missingApprovedNote')}</span>
              </div>
            )}

            <TimelineDisclaimer />
          </div>
        ) : null}
      </section>

      {hasVersionChart && analytics.groupedVersionDownloads.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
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
                  tick={(tickProps: { x?: number | string; y?: number | string; payload?: { value?: string } }) => {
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
                              {mcSummary}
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

                    const row = entries[0]?.payload as { versionNumber?: string; mcVersions?: string } | undefined;
                    const headerLabel = row?.mcVersions
                      ? `${row.versionNumber ?? ''} · MC ${row.mcVersions}`
                      : (row?.versionNumber ?? '');
                    const total = entries.reduce((sum, item) => sum + Number(item.value ?? 0), 0);

                    return (
                      <div className="grid min-w-36 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                        {headerLabel && <div className="font-medium">{headerLabel}</div>}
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
                                  {formatCompactNumber(Number(item.value ?? 0))}
                                </span>
                              </div>
                            );
                          })}
                          <div className="flex items-center justify-between gap-4 border-t border-border/50 pt-1.5">
                            <span className="font-medium text-muted-foreground">Total</span>
                            <span className="font-mono font-semibold text-foreground tabular-nums">
                              {formatCompactNumber(total)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                {loaderSeries.map((series) => (
                  <Bar
                    key={series.key}
                    dataKey={series.key}
                    fill={series.color}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                ))}
              </BarChart>
            </ChartContainer>
          </ChartPanel>
        </section>
      )}
    </div>
  );
}
