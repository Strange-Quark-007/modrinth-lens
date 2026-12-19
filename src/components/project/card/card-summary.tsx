'use client';

import { cn } from 'cn';
import { ArrowUpRight, Box } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { ModrinthIcon } from '@/components/icons/modrinth-icon';
import { getPlatformLabel, isKnownPlatformTag } from '@/components/icons/platform-icons';
import { LoaderBadge, ProjectTypeBadge } from '@/components/project/platform-badges';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

interface CardSummaryProps {
  projectHref: string;
  modrinthHref?: string;
  iconUrl?: string | null;
  title: string;
  description: string;
  author?: string;
  authorIsOrganization?: boolean;
  showAuthor: boolean;
  projectTypes: string[];
  status?: Project['status'];
  loaders: string[];
}

const SUMMARY_ROOT_CLASS = 'flex min-w-0 items-start gap-3.5';
const SUMMARY_ICON_CLASS = 'size-20 shrink-0 rounded-lg border border-border/80 bg-muted shadow-sm';
const SUMMARY_DESCRIPTION_CLASS = 'h-10';
const SUMMARY_BADGE_CLASS = 'h-6 rounded-full px-2.5 text-xs';

export function CardSummary({
  projectHref,
  modrinthHref,
  iconUrl,
  title,
  description,
  author,
  authorIsOrganization = false,
  showAuthor,
  projectTypes,
  status,
  loaders,
}: CardSummaryProps) {
  const { richT, t } = useT();
  const uniqueLoaders = Array.from(new Set(loaders.filter(isKnownPlatformTag)));
  const visibleLoaders = uniqueLoaders.slice(0, 4);
  const hiddenLoaders = uniqueLoaders.slice(4);
  const extraLoaderCount = hiddenLoaders.length;

  return (
    <div className={SUMMARY_ROOT_CLASS}>
      <Link
        href={projectHref}
        aria-label={title}
        className={cn(SUMMARY_ICON_CLASS, 'flex items-center justify-center overflow-hidden')}
      >
        {iconUrl ? (
          <Image
            src={iconUrl}
            alt=""
            width={80}
            height={80}
            className="max-h-full max-w-full object-contain drop-shadow-xs"
          />
        ) : (
          <Box className="size-15 text-muted-foreground/50" aria-hidden="true" />
        )}
      </Link>

      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <Link
            href={projectHref}
            className="truncate text-base font-semibold text-foreground hover:underline max-w-sm"
          >
            {title}
          </Link>
          {showAuthor && author && (
            <Text variant="small" muted className="text-xs">
              {richT('label.byAuthor', {
                author,
                link: (chunk) =>
                  authorIsOrganization ? (
                    <span className="text-foreground/80">{chunk}</span>
                  ) : (
                    <Link
                      href={`/user/${encodeURIComponent(author)}`}
                      className="transition-colors hover:text-foreground hover:underline"
                    >
                      {chunk}
                    </Link>
                  ),
              })}
            </Text>
          )}
          {modrinthHref && (
            <Tooltip>
              <TooltipTrigger
                delay={400}
                render={
                  <a
                    href={modrinthHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('label.viewOnModrinth')}
                    className={cn(
                      SUMMARY_BADGE_CLASS,
                      'p-1 inline-flex shrink-0 items-center gap-1 border border-border bg-secondary text-muted-foreground transition-colors hover:text-foreground'
                    )}
                  >
                    <ModrinthIcon className="size-4 text-[#00AF5C]" />
                    <ArrowUpRight className="size-3 self-start" aria-hidden="true" />
                  </a>
                }
              />
              <TooltipContent>{t('label.viewOnModrinth')}</TooltipContent>
            </Tooltip>
          )}
        </div>

        <Text variant="small" muted className={cn(SUMMARY_DESCRIPTION_CLASS, 'line-clamp-2 text-xs leading-relaxed')}>
          {description}
        </Text>

        <div className="flex flex-wrap items-center gap-1.5">
          {projectTypes.map((type) => (
            <ProjectTypeBadge key={type} type={type} />
          ))}
          {status && status !== 'approved' && <ProjectTypeBadge type={status} />}
          {visibleLoaders.map((tag) => (
            <LoaderBadge key={tag} tag={tag} />
          ))}
          {extraLoaderCount > 0 && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge
                    variant="outline"
                    className={cn(SUMMARY_BADGE_CLASS, 'bg-secondary px-2 text-muted-foreground')}
                  >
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

export function CardSummarySkeleton() {
  return (
    <div className={SUMMARY_ROOT_CLASS}>
      <Skeleton className={SUMMARY_ICON_CLASS} />

      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-6 w-44" />
        <div className={cn('space-y-1.5 py-0.5', SUMMARY_DESCRIPTION_CLASS)}>
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-4 w-3/4 max-w-xs" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className={cn(SUMMARY_BADGE_CLASS, 'w-14')} />
          <Skeleton className={cn(SUMMARY_BADGE_CLASS, 'w-20')} />
          <Skeleton className={cn(SUMMARY_BADGE_CLASS, 'w-20')} />
        </div>
      </div>
    </div>
  );
}
