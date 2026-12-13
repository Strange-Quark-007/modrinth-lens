'use client';

import { cn } from 'cn';
import Link from 'next/link';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import type { BaseProjectType } from '@/hooks/modrinth/client';
import { useModrinthProjectTypeCounts } from '@/hooks/modrinth/useLifecycle';
import { useModrinthRecentVersionSupport } from '@/hooks/modrinth/useVersionSupport';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatRelativeTime } from '@/lib/format';

const TYPE_COLORS: Record<BaseProjectType, string> = {
  mod: 'bg-emerald-500',
  resourcepack: 'bg-sky-500',
  datapack: 'bg-amber-500',
  modpack: 'bg-violet-500',
  shader: 'bg-rose-500',
  plugin: 'bg-teal-500',
};

export function InsightsPage() {
  const { t } = useT();
  const typeCounts = useModrinthProjectTypeCounts();
  const versionSupport = useModrinthRecentVersionSupport('mod', 4);
  const nowMs = useNowMs();

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-border pb-6">
        <Heading level={1} className="text-3xl font-semibold tracking-tight">
          {t('insights.title')}
        </Heading>
        <Paragraph className="max-w-2xl text-base text-muted-foreground">{t('insights.description')}</Paragraph>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.composition.heading')}
          </Heading>
          {typeCounts.totalCount !== null && (
            <Text variant="small" muted className="font-mono text-sm">
              {t('insights.composition.total', { count: formatCompactNumber(typeCounts.totalCount) })}
            </Text>
          )}
        </div>

        {typeCounts.error ? (
          <Text variant="small" className="text-destructive">
            {t('insights.composition.error', { message: typeCounts.error.message })}
          </Text>
        ) : (
          <div className="space-y-5 rounded-lg border border-border bg-card p-5 shadow-xs">
            {typeCounts.isLoading ? (
              <Skeleton className="h-3 w-full rounded-full" />
            ) : (
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                {typeCounts.items.map((item) => {
                  if (item.sharePercent === null || item.sharePercent <= 0) {
                    return null;
                  }
                  return (
                    <div
                      key={item.type}
                      style={{ width: `${Math.max(item.sharePercent, 1)}%` }}
                      title={`${t(`categories.${item.type}`)}: ${item.sharePercent.toFixed(1)}%`}
                      className={cn('h-full transition-all', TYPE_COLORS[item.type])}
                    />
                  );
                })}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {typeCounts.items.map((item) => (
                <Link
                  key={item.type}
                  href={`/explorer?type=${item.type}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-border/80 bg-background/60 px-3.5 py-2.5 transition-colors hover:border-foreground/25 hover:bg-secondary/60"
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', TYPE_COLORS[item.type])} />
                    <Text as="span" variant="inherit" className="truncate text-sm font-medium text-foreground">
                      {t(`categories.${item.type}`)}
                    </Text>
                  </span>

                  {item.isLoading ? (
                    <Skeleton className="h-4 w-20" />
                  ) : (
                    <span className="inline-flex shrink-0 items-baseline gap-2 font-mono text-sm tabular-nums">
                      <Text as="span" variant="inherit" className="font-semibold text-foreground">
                        {item.count !== null ? formatCompactNumber(item.count) : '—'}
                      </Text>
                      <Text as="span" variant="inherit" className="text-xs text-muted-foreground">
                        {item.sharePercent !== null ? `${item.sharePercent.toFixed(1)}%` : '—'}
                      </Text>
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {(versionSupport.isLoading || versionSupport.isAvailable) && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
              {t('stats.versionSupport.heading')}
            </Heading>
            <Text variant="small" muted className="text-sm">
              {t('stats.versionSupport.subtitle')}
            </Text>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {versionSupport.isLoading && versionSupport.items.length === 0
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="rounded-lg border border-border bg-card p-4 shadow-xs">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="mt-2 h-7 w-16" />
                    <div className="mt-2 border-t border-border pt-2">
                      <Skeleton className="h-3.5 w-28" />
                    </div>
                  </div>
                ))
              : versionSupport.items.map((item, idx) => {
                  const isLatest = idx === 0;
                  const releasedTime = formatRelativeTime(item.release.date, nowMs);
                  const countsLabel =
                    item.supportedCount !== null && item.totalCount !== null
                      ? `${formatCompactNumber(item.supportedCount)} / ${formatCompactNumber(item.totalCount)}`
                      : undefined;

                  return (
                    <InsightCard
                      key={item.release.series}
                      label={item.release.series}
                      badge={isLatest ? t('stats.versionSupport.latestBadge') : undefined}
                      highlight={isLatest}
                      value={item.percent !== null ? `${item.percent.toFixed(0)}%` : '—'}
                      sublabel={t('stats.versionSupport.released', { time: releasedTime })}
                      meta={countsLabel}
                      isLoading={item.isLoading}
                    />
                  );
                })}
          </dl>
        </section>
      )}
    </div>
  );
}
