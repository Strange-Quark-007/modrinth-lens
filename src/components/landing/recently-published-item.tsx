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
  const { t } = useT();
  const modrinthUrl = `${MODRINTH_URL}/${hit.project_type}/${hit.slug}`;
  const authorHref = `/user/${encodeURIComponent(hit.author)}`;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-(--surface)">
      <div className="flex min-w-0 items-center gap-3">
        <a
          href={modrinthUrl}
          target="_blank"
          rel="noopener noreferrer"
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
            {hit.title}
          </a>
          <Text variant="small" muted className="block truncate text-xs">
            {t('common.by')}{' '}
            <Link href={authorHref} className="transition-colors hover:text-foreground hover:underline">
              {hit.author}
            </Link>
            {approvedAt ? ` · ${formatRelativeTime(approvedAt, nowMs)}` : ''}
          </Text>
        </div>
      </div>

      <Badge variant="outline" className="shrink-0 bg-(--surface) font-mono text-xs tabular-nums shadow-2xs">
        {approvalDelayMs !== null ? t('hero.recent.publishedIn', { duration: formatDurationMs(approvalDelayMs) }) : '—'}
      </Badge>
    </div>
  );
}
