import { Box, Download, Heart, Info, RotateCcwClock } from 'lucide-react';
import Image from 'next/image';

import { getPlatformColor, getPlatformLabel, PlatformIcon } from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatDuration, formatRelativeTime } from '@/lib/format';
import type { Project, ProjectResult } from '@/types/modrinth';

interface ProjectRowProps {
  hit: ProjectResult;
  project?: Project;
  isBatchLoading?: boolean;
  nowMs?: number;
}

export function ProjectRow({ hit, project, isBatchLoading = false, nowMs }: ProjectRowProps) {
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
  const projectTypes = hit.all_project_types?.length ? hit.all_project_types : [hit.project_type];
  const rawTags = project?.loaders ?? [];
  const uniqueTags = Array.from(new Set(rawTags));
  const visibleTags = uniqueTags.slice(0, 4);
  const extraTagCount = uniqueTags.length - visibleTags.length;

  return (
    <a
      href={`https://modrinth.com/${hit.project_type}/${hit.slug}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col gap-3 rounded-lg border border-border bg-(--surface) p-4 shadow-xs transition-all hover:border-foreground/25 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted/60 shadow-sm">
          {hit.icon_url ? (
            <Image
              src={hit.icon_url}
              alt=""
              width={64}
              height={64}
              className="max-h-full max-w-full object-contain drop-shadow-xs"
            />
          ) : (
            <Box className="size-7 text-muted-foreground/50" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <Text variant="base" className="truncate font-semibold text-foreground">
              {hit.title}
            </Text>
            <Text variant="small" muted className="text-xs">
              {t('explorer.row.byAuthor', { author: hit.author })}
            </Text>
          </div>

          <Text variant="small" muted className="line-clamp-2 block text-xs leading-relaxed">
            {hit.description}
          </Text>

          <div className="flex flex-wrap items-center gap-1.5">
            {projectTypes.map((type) => (
              <Badge key={type} variant="outline" className="h-6 border-border bg-foreground/[0.06] px-2.5 text-xs">
                {getPlatformLabel(type)}
              </Badge>
            ))}
            {project?.status && project.status !== 'approved' && (
              <Badge variant="outline" className="h-6 bg-background/70 px-2.5 text-xs">
                {getPlatformLabel(project.status)}
              </Badge>
            )}
            {visibleTags.map((tag) => {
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
            {extraTagCount > 0 && (
              <Badge variant="outline" className="h-6 bg-background/70 px-2 text-xs text-muted-foreground">
                +{extraTagCount}
              </Badge>
            )}
          </div>
        </div>
      </div>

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
                    className="gap-1.5 border-border bg-background font-mono text-xs text-foreground shadow-2xs"
                  >
                    {t('explorer.row.pubDelay', { duration: pubDelay })}
                    <Info className="size-3.5 text-muted-foreground" aria-hidden="true" />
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
            {formatCompactNumber(hit.downloads)}
          </span>
          <span title={t('explorer.row.followersTitle')} className="inline-flex items-center gap-1.5">
            <Heart className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {formatCompactNumber(hit.follows)}
          </span>
        </div>

        <span
          title={t('explorer.row.updatedTitle', { date: formatDate(hit.date_modified) })}
          className="inline-flex items-center gap-1.5"
        >
          <RotateCcwClock className="size-3.5" aria-hidden="true" />
          {formatRelativeTime(hit.date_modified, nowMs)}
        </span>
      </div>
    </a>
  );
}
