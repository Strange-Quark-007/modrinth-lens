'use client';

import { Box } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MODRINTH_URL } from '@/constants/constants';
import { useT } from '@/i18n/utils';
import { formatDurationMs, formatRelativeTime } from '@/lib/format';
import type { ProjectResult } from '@/types/modrinth';

interface RecentlyPublishedItemProps {
  hit: ProjectResult;
  approvedAt?: string | null;
  approvalDelayMs: number | null;
  nowMs?: number;
}

export const RecentlyPublishedSkeleton = () => {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-8 rounded-md" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-5 w-20" />
    </div>
  );
};

export function RecentlyPublishedItem({ hit, approvedAt, approvalDelayMs, nowMs }: RecentlyPublishedItemProps) {
  const { t, richT } = useT();
  const modrinthUrl = `${MODRINTH_URL}/${hit.project_type}/${hit.slug}`;
  const authorHref = `/user/${encodeURIComponent(hit.author)}`;

  const authorParams = {
    author: hit.author,
    link: (chunk: React.ReactNode) => (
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
    : richT('hero.recent.byAuthor', authorParams);

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href={modrinthUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('label.openOnModrinth', { title: hit.title })}
          className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted"
        >
          {hit.icon_url ? (
            <Image src={hit.icon_url} alt="" width={32} height={32} className="max-h-full max-w-full object-contain" />
          ) : (
            <Box className="size-4 text-muted-foreground/50" aria-hidden="true" />
          )}
        </Link>
        <div className="min-w-0">
          <Link
            href={modrinthUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm font-medium text-foreground hover:underline"
          >
            {hit.title}
          </Link>
          <Text variant="small" muted className="block truncate text-xs">
            {authorContent}
          </Text>
        </div>
      </div>

      <Badge variant="outline" className="shrink-0 bg-secondary font-mono text-xs tabular-nums shadow-2xs">
        {approvalDelayMs !== null ? t('hero.recent.publishedIn', { duration: formatDurationMs(approvalDelayMs) }) : '—'}
      </Badge>
    </div>
  );
}
