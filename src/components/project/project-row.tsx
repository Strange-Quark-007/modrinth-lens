import { Box, Download, Gamepad2, Heart, Info, Layers, RotateCcwClock } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { getPlatformColor, getPlatformLabel, PlatformIcon } from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MODRINTH_URL } from '@/constants/constants';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatDuration, formatRelativeTime } from '@/lib/format';
import type { Project, ProjectResult } from '@/types/modrinth';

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
  const uniqueLoaders = Array.from(new Set(loaders));
  const visibleLoaders = uniqueLoaders.slice(0, 4);
  const hiddenLoaders = uniqueLoaders.slice(4);
  const extraLoaderCount = hiddenLoaders.length;

  return (
    <div className="flex min-w-0 items-start gap-3.5">
      <a
        href={modrinthUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted/60 shadow-sm"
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
            {title}
          </a>
          {showAuthor && author && (
            <span className="text-xs text-muted-foreground">
              {t('common.by')}{' '}
              <Link
                href={`/user/${encodeURIComponent(author)}`}
                className="transition-colors hover:text-foreground hover:underline"
              >
                {author}
              </Link>
            </span>
          )}
        </div>

        <Text variant="small" muted className="line-clamp-2 block text-xs leading-relaxed">
          {description}
        </Text>

        <div className="flex flex-wrap items-center gap-1.5">
          {projectTypes.map((type) => (
            <Badge key={type} variant="outline" className="h-6 border-border bg-foreground/[0.06] px-2.5 text-xs">
              {getPlatformLabel(type)}
            </Badge>
          ))}
          {status && status !== 'approved' && (
            <Badge variant="outline" className="h-6 bg-background/70 px-2.5 text-xs">
              {getPlatformLabel(status)}
            </Badge>
          )}
          {visibleLoaders.map((tag) => {
            const color = getPlatformColor(tag);
            return (
              <Badge
                key={tag}
                variant="outline"
                style={color ? { color } : undefined}
                className="h-6 gap-1.5 bg-background/70 px-2.5 text-xs [&>svg]:size-4!"
              >
                <PlatformIcon tag={tag} className="size-4 shrink-0" />
                {getPlatformLabel(tag)}
              </Badge>
            );
          })}
          {extraLoaderCount > 0 && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge variant="outline" className="h-6 bg-background/70 px-2 text-xs text-muted-foreground">
                    +{extraLoaderCount}
                  </Badge>
                }
              />
              <TooltipContent>{hiddenLoaders.map(getPlatformLabel).join(', ')}</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
}

interface ProjectRowMetricsProps {
  project?: Project;
  isBatchLoading: boolean;
  downloads: number;
  followers: number;
  versionCount?: number;
  gameVersions: string[];
  updatedAt?: string;
  nowMs?: number;
}

function ProjectRowMetrics({
  project,
  isBatchLoading,
  downloads,
  followers,
  versionCount,
  gameVersions,
  updatedAt,
  nowMs,
}: ProjectRowMetricsProps) {
  const { t } = useT();

  let pubDelay: string | null = null;
  let pubDelayReason: string | null = null;
  let pubDelayReasonTitle: string | null = null;

  if (project) {
    if (!project.published || !project.approved) {
      pubDelayReason = t('explorer.row.pubDelayMissingApproved');
    } else {
      const diffMs = new Date(project.approved).getTime() - new Date(project.published).getTime();
      if (Number.isNaN(diffMs) || diffMs < 0) {
        pubDelayReason = t('explorer.row.pubDelayInvalidOrder');
      } else if (diffMs === 0) {
        pubDelayReason = t('explorer.row.pubDelayLegacy');
        pubDelayReasonTitle = t('explorer.row.pubDelayLegacyTitle');
      } else {
        pubDelay = formatDuration(project.published, project.approved);
      }
    }
  } else if (!isBatchLoading) {
    pubDelayReason = t('explorer.row.pubDelayUnavailable');
  }

  const latestGameVersion = getLatestGameVersion(gameVersions);
  const extraGameVersions = Math.max(0, gameVersions.length - 1);
  const recentGameVersions = [...gameVersions].reverse();
  const maxTooltipVersions = 14;
  const tooltipVersionsText =
    recentGameVersions.length > maxTooltipVersions
      ? `${recentGameVersions.slice(0, maxTooltipVersions).join(', ')} (+${recentGameVersions.length - maxTooltipVersions} more)`
      : recentGameVersions.join(', ');

  return (
    <div className="flex shrink-0 flex-col items-start gap-1.5 font-mono text-xs tabular-nums text-muted-foreground sm:items-end">
      <div>
        {isBatchLoading && !project ? (
          <Skeleton className="h-5 w-24" />
        ) : pubDelay ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Badge
                  variant="outline"
                  className="border-border bg-background font-mono text-xs text-foreground shadow-2xs"
                >
                  {t('explorer.row.pubDelay', { duration: pubDelay })}
                </Badge>
              }
            />
            <TooltipContent>{t('explorer.row.pubDelayTitle')}</TooltipContent>
          </Tooltip>
        ) : (
          pubDelayReason &&
          (pubDelayReasonTitle ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-border bg-background font-mono text-[11px] text-muted-foreground"
                  >
                    {pubDelayReason}
                    <Info className="size-3.5 shrink-0" aria-hidden="true" />
                  </Badge>
                }
              />
              <TooltipContent>{pubDelayReasonTitle}</TooltipContent>
            </Tooltip>
          ) : (
            <Badge
              variant="outline"
              className="border-border bg-background font-mono text-[11px] text-muted-foreground"
            >
              {pubDelayReason}
            </Badge>
          ))
        )}
      </div>

      <div className="flex items-center gap-4 text-foreground/90">
        <span title={t('explorer.row.downloadsTitle')} className="inline-flex items-center gap-1.5">
          <Download className="size-3.5 text-muted-foreground" aria-hidden="true" />
          {formatCompactNumber(downloads)}
        </span>
        <span title={t('explorer.row.followersTitle')} className="inline-flex items-center gap-1.5">
          <Heart className="size-3.5 text-muted-foreground" aria-hidden="true" />
          {formatCompactNumber(followers)}
        </span>
      </div>

      {(latestGameVersion || versionCount !== undefined) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {latestGameVersion && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex items-center gap-1.5">
                    <Gamepad2 className="size-3.5" aria-hidden="true" />
                    {extraGameVersions > 0
                      ? t('explorer.row.gameVersionMore', { version: latestGameVersion, extra: extraGameVersions })
                      : t('explorer.row.gameVersion', { version: latestGameVersion })}
                  </span>
                }
              />
              <TooltipContent className="max-w-xs">{tooltipVersionsText}</TooltipContent>
            </Tooltip>
          )}
          {versionCount !== undefined && (
            <span
              title={t('explorer.row.versionsTitle', { count: versionCount })}
              className="inline-flex items-center gap-1.5"
            >
              <Layers className="size-3.5" aria-hidden="true" />
              {formatCompactNumber(versionCount)}
            </span>
          )}
        </div>
      )}

      <span
        title={t('explorer.row.updatedTitle', { date: formatDate(updatedAt) })}
        className="inline-flex items-center gap-1.5"
      >
        <RotateCcwClock className="size-3.5" aria-hidden="true" />
        {formatRelativeTime(updatedAt, nowMs)}
      </span>
    </div>
  );
}

interface ProjectRowProps {
  hit?: ProjectResult;
  project?: Project;
  isBatchLoading?: boolean;
  nowMs?: number;
  showAuthor?: boolean;
}

export function ProjectRow({ hit, project, isBatchLoading = false, nowMs, showAuthor = true }: ProjectRowProps) {
  const projectType = hit?.project_type ?? project?.project_type ?? 'mod';
  const slug = hit?.slug ?? project?.slug ?? project?.id ?? '';
  const modrinthUrl = `${MODRINTH_URL}/${projectType}/${slug}`;
  const gameVersions = project?.game_versions?.length ? project.game_versions : (hit?.versions ?? []);

  return (
    <div className="group flex flex-col gap-3 rounded-lg border border-border bg-(--surface) p-4 shadow-xs transition-all hover:border-foreground/25 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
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

      <ProjectRowMetrics
        project={project}
        isBatchLoading={isBatchLoading}
        downloads={hit?.downloads ?? project?.downloads ?? 0}
        followers={hit?.follows ?? project?.followers ?? 0}
        versionCount={project?.versions.length}
        gameVersions={gameVersions}
        updatedAt={hit?.date_modified ?? project?.updated}
        nowMs={nowMs}
      />
    </div>
  );
}
