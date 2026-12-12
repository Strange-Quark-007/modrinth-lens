'use client';

import Image from 'next/image';
import Link from 'next/link';

import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { ProjectResult } from '@/types/modrinth';

interface RecentlyPublishedItemProps {
  hit: ProjectResult;
  approvalDelayMs: number | null;
}

export function RecentlyPublishedItem({ hit, approvalDelayMs }: RecentlyPublishedItemProps) {
  const { t } = useT();

  return (
    <Link
      href={`/project/${hit.project_id}`}
      className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40"
    >
      <div className="flex min-w-0 items-center gap-3">
        {hit.icon_url ? (
          <Image
            src={hit.icon_url}
            alt=""
            width={32}
            height={32}
            className="size-8 shrink-0 rounded-md border border-border object-cover"
          />
        ) : (
          <div className="size-8 shrink-0 rounded-md bg-muted" />
        )}
        <div className="min-w-0">
          <Text variant="small" className="block truncate font-medium text-foreground">
            {hit.title}
          </Text>
          <Text variant="small" muted className="block truncate text-xs">
            {t('hero.recent.byAuthor', { author: hit.author, type: hit.project_type })}
          </Text>
        </div>
      </div>

      <Badge variant="outline" className="shrink-0 font-mono text-xs tabular-nums">
        {approvalDelayMs !== null ? t('hero.recent.publishedIn', { duration: formatDurationMs(approvalDelayMs) }) : '—'}
      </Badge>
    </Link>
  );
}
