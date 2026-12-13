'use client';

import { Box } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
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

export function RecentlyPublishedItem({ hit, approvedAt, approvalDelayMs, nowMs }: RecentlyPublishedItemProps) {
  const { t, richT } = useT();
  const modrinthUrl = `${MODRINTH_URL}/${hit.project_type}/${hit.slug}`;
  const authorHref = `/user/${encodeURIComponent(hit.author)}`;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted">
      <div className="flex min-w-0 items-center gap-3">
        <a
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
        </a>
        <div className="min-w-0">
          <a
            href={modrinthUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm font-medium text-foreground hover:underline"
          >
            <Text as="span" variant="inherit">
              {hit.title}
            </Text>
          </a>
          <Text variant="small" muted className="block truncate text-xs">
            {approvedAt
              ? richT('hero.recent.byAuthorApproved', {
                  author: hit.author,
                  time: formatRelativeTime(approvedAt, nowMs),
                  link: (chunk) => (
                    <Link href={authorHref} className="transition-colors hover:text-foreground hover:underline">
                      {chunk}
                    </Link>
                  ),
                })
              : richT('hero.recent.byAuthor', {
                  author: hit.author,
                  link: (chunk) => (
                    <Link href={authorHref} className="transition-colors hover:text-foreground hover:underline">
                      {chunk}
                    </Link>
                  ),
                })}
          </Text>
        </div>
      </div>

      <Badge variant="outline" className="shrink-0 bg-secondary font-mono text-xs tabular-nums shadow-2xs">
        <Text as="span" variant="inherit">
          {approvalDelayMs !== null
            ? t('hero.recent.publishedIn', { duration: formatDurationMs(approvalDelayMs) })
            : '—'}
        </Text>
      </Badge>
    </div>
  );
}
