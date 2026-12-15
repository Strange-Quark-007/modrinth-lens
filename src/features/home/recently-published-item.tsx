'use client';

import { cn } from 'cn';
import { Box } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/utils';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { ProjectResult } from '@/types/modrinth';
import type { ProjectResultWithOrganization } from '@/types/types';

interface RecentlyPublishedItemProps {
  hit: ProjectResult;
  approvedAt?: string | null;
  approvalDelayMs: number | null;
  nowMs?: number;
}

const ROW_CLASS = 'flex items-center justify-between gap-3 px-4 py-2.5';
const ICON_CLASS = 'size-8 shrink-0 rounded-md';
const BADGE_CLASS = 'shrink-0 rounded-full';

export const RecentlyPublishedSkeleton = () => {
  return (
    <div className={ROW_CLASS}>
      <div className="flex items-center gap-3">
        <Skeleton className={ICON_CLASS} />
        <div className="space-y-1">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <Skeleton className={cn('h-5 w-20', BADGE_CLASS)} />
    </div>
  );
};

export function RecentlyPublishedItem({ hit, approvedAt, approvalDelayMs, nowMs }: RecentlyPublishedItemProps) {
  const { richT } = useT();
  const projectHref = `/project/${encodeURIComponent(hit.slug || hit.project_id)}`;
  const organization = (hit as ProjectResultWithOrganization).organization;
  const author = organization ?? hit.author;
  const authorHref = `/user/${encodeURIComponent(author)}`;

  const authorParams = {
    author,
    link: (chunk: React.ReactNode) =>
      organization ? (
        <span className="text-foreground/80">{chunk}</span>
      ) : (
        <Link href={authorHref} className="transition-colors hover:text-foreground hover:underline">
          {chunk}
        </Link>
      ),
  };

  const authorContent = approvedAt
    ? richT('hero.recent.byAuthorApproved', {
        ...authorParams,
        time: formatRelativeTime(approvedAt, nowMs),
      })
    : richT('label.byAuthor', authorParams);

  return (
    <div className={cn(ROW_CLASS, 'transition-colors hover:bg-muted')}>
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href={projectHref}
          aria-label={hit.title}
          className={cn(ICON_CLASS, 'flex items-center justify-center overflow-hidden border border-border bg-muted')}
        >
          {hit.icon_url ? (
            <Image src={hit.icon_url} alt="" width={32} height={32} className="max-h-full max-w-full object-contain" />
          ) : (
            <Box className="size-4 text-muted-foreground/50" aria-hidden="true" />
          )}
        </Link>
        <div className="min-w-0">
          <Link href={projectHref} className="block truncate text-sm font-medium text-foreground hover:underline">
            {hit.title}
          </Link>
          <Text variant="small" muted className="block truncate text-xs">
            {authorContent}
          </Text>
        </div>
      </div>

      <Badge variant="outline" className={cn(BADGE_CLASS, 'bg-secondary font-mono text-xs tabular-nums shadow-2xs')}>
        {approvalDelayMs !== null ? formatDurationMs(approvalDelayMs) : '—'}
      </Badge>
    </div>
  );
}
