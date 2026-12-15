'use client';

import { Calendar, Download, Gamepad2, Heart, Layers, RotateCcwClock } from 'lucide-react';

import { MetaItem } from '@/components/typography/meta-item';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatFullNumber, formatRelativeTime } from '@/lib/format';
import { getLatestGameVersion, isStableReleaseVersion } from '@/lib/version-support';

interface CardMetricsProps {
  downloads: number;
  followers: number;
  versionCount?: number;
  gameVersions: string[];
  updatedAt?: string;
  publishedAt?: string;
  dateDisplay?: 'updated' | 'published';
  nowMs?: number;
}

const METRICS_ROOT_CLASS =
  'flex min-w-0 flex-col items-start gap-1.5 border-t border-border pt-3 font-mono text-xs tabular-nums text-muted-foreground md:items-end md:border-t-0 md:border-l md:pt-0 md:pl-5';

export function CardMetrics({
  downloads,
  followers,
  versionCount,
  gameVersions,
  updatedAt,
  publishedAt,
  dateDisplay = 'updated',
  nowMs,
}: CardMetricsProps) {
  const { t } = useT();

  const stableGameVersions = gameVersions.filter(isStableReleaseVersion);
  const latestGameVersion = getLatestGameVersion(stableGameVersions);
  const extraGameVersions = Math.max(0, stableGameVersions.length - 1);
  const recentGameVersions = [...stableGameVersions].reverse();
  const maxTooltipVersions = 14;
  const tooltipVersionsText =
    recentGameVersions.length > maxTooltipVersions
      ? `${recentGameVersions.slice(0, maxTooltipVersions).join(', ')} (+${recentGameVersions.length - maxTooltipVersions} more)`
      : recentGameVersions.join(', ');

  return (
    <div className={METRICS_ROOT_CLASS}>
      <div className="flex items-center gap-4 text-foreground/90">
        <MetaItem icon={Download} title={t('explorer.row.downloadsTitle', { count: formatFullNumber(downloads) })}>
          {formatCompactNumber(downloads)}
        </MetaItem>
        <MetaItem icon={Heart} title={t('explorer.row.followersTitle', { count: formatFullNumber(followers) })}>
          {formatCompactNumber(followers)}
        </MetaItem>
      </div>

      {(latestGameVersion || versionCount !== undefined) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {latestGameVersion && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <MetaItem icon={Gamepad2}>
                    {extraGameVersions > 0
                      ? t('explorer.row.gameVersionMore', { version: latestGameVersion, extra: extraGameVersions })
                      : latestGameVersion}
                  </MetaItem>
                }
              />
              <TooltipContent className="max-w-xs">{tooltipVersionsText}</TooltipContent>
            </Tooltip>
          )}
          {versionCount !== undefined && (
            <MetaItem icon={Layers} title={t('explorer.row.versionsTitle', { count: versionCount })}>
              {formatCompactNumber(versionCount)}
            </MetaItem>
          )}
        </div>
      )}

      {dateDisplay === 'published' ? (
        <MetaItem icon={Calendar} title={t('explorer.row.publishedTitle', { date: formatDate(publishedAt) })}>
          {formatRelativeTime(publishedAt, nowMs)}
        </MetaItem>
      ) : (
        <MetaItem icon={RotateCcwClock} title={t('explorer.row.updatedTitle', { date: formatDate(updatedAt) })}>
          {formatRelativeTime(updatedAt, nowMs)}
        </MetaItem>
      )}
    </div>
  );
}

export function CardMetricsSkeleton() {
  return (
    <div className={METRICS_ROOT_CLASS}>
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-12" />
      </div>
      <Skeleton className="h-4 w-28" />
    </div>
  );
}
