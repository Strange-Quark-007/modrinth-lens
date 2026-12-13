'use client';

import { Calendar, Download, Gamepad2, Heart, Layers, RotateCcwClock } from 'lucide-react';

import { Text } from '@/components/typography/text';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatRelativeTime } from '@/lib/format';

function parseNumericVersion(version: string): number[] | null {
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(version)) {
    return null;
  }
  return version.split('.').map(Number);
}

function getLatestGameVersion(versions: string[]): string | null {
  if (versions.length === 0) {
    return null;
  }

  let best: string | null = null;
  let bestParts: number[] | null = null;

  for (const version of versions) {
    const parts = parseNumericVersion(version);
    if (!parts) {
      continue;
    }
    if (!bestParts) {
      best = version;
      bestParts = parts;
      continue;
    }
    const len = Math.max(parts.length, bestParts.length);
    for (let i = 0; i < len; i++) {
      const a = parts[i] ?? 0;
      const b = bestParts[i] ?? 0;
      if (a !== b) {
        if (a > b) {
          best = version;
          bestParts = parts;
        }
        break;
      }
    }
  }

  return best ?? versions[versions.length - 1] ?? null;
}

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

  const latestGameVersion = getLatestGameVersion(gameVersions);
  const extraGameVersions = Math.max(0, gameVersions.length - 1);
  const recentGameVersions = [...gameVersions].reverse();
  const maxTooltipVersions = 14;
  const tooltipVersionsText =
    recentGameVersions.length > maxTooltipVersions
      ? `${recentGameVersions.slice(0, maxTooltipVersions).join(', ')} (+${recentGameVersions.length - maxTooltipVersions} more)`
      : recentGameVersions.join(', ');

  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5 border-t border-border pt-3 font-mono text-xs tabular-nums text-muted-foreground md:items-end md:border-t-0 md:border-l md:pt-0 md:pl-5">
      <div className="flex items-center gap-4 text-foreground/90">
        <Text
          as="span"
          variant="inherit"
          title={t('explorer.row.downloadsTitle')}
          className="inline-flex items-center gap-1.5"
        >
          <Download className="size-4 text-muted-foreground" aria-hidden="true" />
          {formatCompactNumber(downloads)}
        </Text>
        <Text
          as="span"
          variant="inherit"
          title={t('explorer.row.followersTitle')}
          className="inline-flex items-center gap-1.5"
        >
          <Heart className="size-4 text-muted-foreground" aria-hidden="true" />
          {formatCompactNumber(followers)}
        </Text>
      </div>

      {(latestGameVersion || versionCount !== undefined) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {latestGameVersion && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex items-center gap-1.5">
                    <Gamepad2 className="size-4" aria-hidden="true" />
                    <Text as="span" variant="inherit">
                      {extraGameVersions > 0
                        ? t('explorer.row.gameVersionMore', { version: latestGameVersion, extra: extraGameVersions })
                        : t('explorer.row.gameVersion', { version: latestGameVersion })}
                    </Text>
                  </span>
                }
              />
              <TooltipContent className="max-w-xs">
                <Text as="span" variant="inherit">
                  {tooltipVersionsText}
                </Text>
              </TooltipContent>
            </Tooltip>
          )}
          {versionCount !== undefined && (
            <Text
              as="span"
              variant="inherit"
              title={t('explorer.row.versionsTitle', { count: versionCount })}
              className="inline-flex items-center gap-1.5"
            >
              <Layers className="size-4" aria-hidden="true" />
              {formatCompactNumber(versionCount)}
            </Text>
          )}
        </div>
      )}

      {dateDisplay === 'published' ? (
        <Text
          as="span"
          variant="inherit"
          title={t('explorer.row.publishedTitle', { date: formatDate(publishedAt) })}
          className="inline-flex items-center gap-1.5"
        >
          <Calendar className="size-4" aria-hidden="true" />
          {formatRelativeTime(publishedAt, nowMs)}
        </Text>
      ) : (
        <Text
          as="span"
          variant="inherit"
          title={t('explorer.row.updatedTitle', { date: formatDate(updatedAt) })}
          className="inline-flex items-center gap-1.5"
        >
          <RotateCcwClock className="size-4" aria-hidden="true" />
          {formatRelativeTime(updatedAt, nowMs)}
        </Text>
      )}
    </div>
  );
}
