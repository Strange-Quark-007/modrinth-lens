'use client';

import { Box, Calendar, Download, Gamepad2, Heart, History, Layers, RotateCcwClock } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import {
  getPlatformColor,
  getPlatformLabel,
  isKnownPlatformTag,
  PlatformIcon,
} from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MODRINTH_URL } from '@/constants/constants';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { Project, ProjectResult, Version } from '@/types/modrinth';

import { ProjectTimelineModal } from './project-timeline-modal';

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

interface ProjectRowSummaryProps {
  modrinthUrl: string;
  iconUrl?: string | null;
  title: string;
  description: string;
  author?: string;
  showAuthor: boolean;
  projectTypes: string[];
  status?: Project['status'];
  loaders: string[];
}

function ProjectRowSummary({
  modrinthUrl,
  iconUrl,
  title,
  description,
  author,
  showAuthor,
  projectTypes,
  status,
  loaders,
}: ProjectRowSummaryProps) {
  const { t } = useT();
  const uniqueLoaders = Array.from(new Set(loaders.filter(isKnownPlatformTag)));
  const visibleLoaders = uniqueLoaders.slice(0, 4);
  const hiddenLoaders = uniqueLoaders.slice(4);
  const extraLoaderCount = hiddenLoaders.length;

  return (
    <div className="flex min-w-0 items-start gap-3.5">
      <a
        href={modrinthUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('label.openOnModrinth', { title })}
        className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted shadow-sm"
      >
        {iconUrl ? (
          <Image
            src={iconUrl}
            alt=""
            width={64}
            height={64}
            className="max-h-full max-w-full object-contain drop-shadow-xs"
          />
        ) : (
          <Box className="size-7 text-muted-foreground/50" aria-hidden="true" />
        )}
      </a>

      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <a
            href={modrinthUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-base font-semibold text-foreground hover:underline"
          >
            <Text as="span" variant="inherit">
              {title}
            </Text>
          </a>
          {showAuthor && author && (
            <Text as="span" variant="inherit" className="text-xs text-muted-foreground">
              {t('label.by')}{' '}
              <Link
                href={`/user/${encodeURIComponent(author)}`}
                className="transition-colors hover:text-foreground hover:underline"
              >
                <Text as="span" variant="inherit">
                  {author}
                </Text>
              </Link>
            </Text>
          )}
        </div>

        <Text variant="small" muted className="line-clamp-2 block text-xs leading-relaxed">
          {description}
        </Text>

        <div className="flex flex-wrap items-center gap-1.5">
          {projectTypes.map((type) => (
            <Badge key={type} variant="outline" className="h-6 border-border bg-secondary px-2.5 text-xs">
              <Text as="span" variant="inherit">
                {getPlatformLabel(type)}
              </Text>
            </Badge>
          ))}
          {status && status !== 'approved' && (
            <Badge variant="outline" className="h-6 bg-secondary px-2.5 text-xs">
              <Text as="span" variant="inherit">
                {getPlatformLabel(status)}
              </Text>
            </Badge>
          )}
          {visibleLoaders.map((tag) => {
            const color = getPlatformColor(tag);
            return (
              <Badge
                key={tag}
                variant="outline"
                style={color ? { color } : undefined}
                className="h-6 gap-1.5 bg-secondary px-2.5 text-xs [&>svg]:size-4!"
              >
                <PlatformIcon tag={tag} className="size-4 shrink-0" />
                <Text as="span" variant="inherit">
                  {getPlatformLabel(tag)}
                </Text>
              </Badge>
            );
          })}
          {extraLoaderCount > 0 && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge variant="outline" className="h-6 bg-secondary px-2 text-xs text-muted-foreground">
                    <Text as="span" variant="inherit">
                      +{extraLoaderCount}
                    </Text>
                  </Badge>
                }
              />
              <TooltipContent>
                <Text as="span" variant="inherit">
                  {hiddenLoaders.map(getPlatformLabel).join(', ')}
                </Text>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProjectRowTimelineProps {
  project?: Project;
  earliestVersion?: Version;
  isBatchLoading: boolean;
  isEarliestVersionLoading: boolean;
}

function getPositiveDiffMs(startIso?: string | null, endIso?: string | null): number | null {
  if (!startIso || !endIso) {
    return null;
  }
  const diff = new Date(endIso).getTime() - new Date(startIso).getTime();
  return !Number.isNaN(diff) && diff > 0 ? diff : null;
}

function ProjectRowTimeline({
  project,
  earliestVersion,
  isBatchLoading,
  isEarliestVersionLoading,
}: ProjectRowTimelineProps) {
  const { t } = useT();
  const [timelineOpen, setTimelineOpen] = useState(false);

  const isLoading = (isBatchLoading && !project) || isEarliestVersionLoading;
  const uploadDiffMs = project ? getPositiveDiffMs(earliestVersion?.date_published, project.approved) : null;
  const createdDiffMs = project ? getPositiveDiffMs(project.published, project.approved) : null;

  return (
    <div className="flex min-w-0 flex-col justify-center gap-1.5 border-t border-border pt-3 font-mono text-xs tabular-nums md:border-t-0 md:border-l md:pt-0 md:pl-5">
      {isLoading ? (
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      ) : project ? (
        <>
          {!project.approved ? (
            <Text as="span" variant="inherit" className="font-sans text-sm text-muted-foreground">
              {t('explorer.row.noApprovalRecorded')}
            </Text>
          ) : (
            <>
              <div
                title={t('explorer.row.uploadToApprovedTitle')}
                className="flex items-center justify-between gap-3 whitespace-nowrap text-foreground"
              >
                <Text as="span" variant="inherit" className="font-sans text-xs text-muted-foreground">
                  {t('explorer.row.uploadToApproved')}
                </Text>
                <Text as="span" variant="inherit" className="font-medium">
                  {uploadDiffMs !== null ? formatDurationMs(uploadDiffMs) : t('explorer.row.delayUnavailable')}
                </Text>
              </div>

              <div
                title={t('explorer.row.createdToApprovedTitle')}
                className="flex items-center justify-between gap-3 whitespace-nowrap text-muted-foreground"
              >
                <Text as="span" variant="inherit" className="font-sans text-xs">
                  {t('explorer.row.createdToApproved')}
                </Text>
                <Text as="span" variant="inherit">
                  {createdDiffMs !== null ? formatDurationMs(createdDiffMs) : t('explorer.row.delayUnavailable')}
                </Text>
              </div>
            </>
          )}

          <div className="pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setTimelineOpen(true)}
              className="rounded-full px-2.5 font-mono"
            >
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              <Text as="span" variant="inherit">
                {t('explorer.row.timelineButton')}
              </Text>
            </Button>
            <ProjectTimelineModal project={project} open={timelineOpen} onOpenChange={setTimelineOpen} />
          </div>
        </>
      ) : (
        <Badge
          variant="outline"
          className="w-fit border-border bg-background font-mono text-[11px] text-muted-foreground"
        >
          <Text as="span" variant="inherit">
            {t('explorer.row.pubDelayUnavailable')}
          </Text>
        </Badge>
      )}
    </div>
  );
}

interface ProjectRowMetricsProps {
  downloads: number;
  followers: number;
  versionCount?: number;
  gameVersions: string[];
  updatedAt?: string;
  publishedAt?: string;
  dateDisplay?: 'updated' | 'published';
  nowMs?: number;
}

function ProjectRowMetrics({
  downloads,
  followers,
  versionCount,
  gameVersions,
  updatedAt,
  publishedAt,
  dateDisplay = 'updated',
  nowMs,
}: ProjectRowMetricsProps) {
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

interface ProjectRowProps {
  hit?: ProjectResult;
  project?: Project;
  earliestVersion?: Version;
  isBatchLoading?: boolean;
  isEarliestVersionLoading?: boolean;
  nowMs?: number;
  showAuthor?: boolean;
  dateDisplay?: 'updated' | 'published';
}

export function ProjectRow({
  hit,
  project,
  earliestVersion,
  isBatchLoading = false,
  isEarliestVersionLoading = false,
  nowMs,
  showAuthor = true,
  dateDisplay = 'updated',
}: ProjectRowProps) {
  const projectType = hit?.project_type ?? project?.project_type ?? 'mod';
  const slug = hit?.slug ?? project?.slug ?? project?.id ?? '';
  const modrinthUrl = `${MODRINTH_URL}/${projectType}/${slug}`;
  const gameVersions = project?.game_versions?.length ? project.game_versions : (hit?.versions ?? []);

  return (
    <div className="group grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 shadow-xs transition-all hover:border-foreground/25 hover:shadow-sm md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-5">
      <ProjectRowSummary
        modrinthUrl={modrinthUrl}
        iconUrl={hit?.icon_url ?? project?.icon_url}
        title={hit?.title ?? project?.title ?? ''}
        description={hit?.description ?? project?.description ?? ''}
        author={hit?.author}
        showAuthor={showAuthor}
        projectTypes={hit?.all_project_types?.length ? hit.all_project_types : [projectType]}
        status={project?.status}
        loaders={project?.loaders ?? []}
      />

      <ProjectRowTimeline
        project={project}
        earliestVersion={earliestVersion}
        isBatchLoading={isBatchLoading}
        isEarliestVersionLoading={isEarliestVersionLoading}
      />

      <ProjectRowMetrics
        downloads={hit?.downloads ?? project?.downloads ?? 0}
        followers={hit?.follows ?? project?.followers ?? 0}
        versionCount={project?.versions.length}
        gameVersions={gameVersions}
        updatedAt={hit?.date_modified ?? project?.updated}
        publishedAt={hit?.date_created ?? project?.published}
        dateDisplay={dateDisplay}
        nowMs={nowMs}
      />
    </div>
  );
}
