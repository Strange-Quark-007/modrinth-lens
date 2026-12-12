'use client';

import Link from 'next/link';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthRecentApprovals } from '@/hooks/useModrinth';
import { useT } from '@/i18n/utils';

import { RecentlyPublishedItem } from './recently-published-item';

export function RecentlyPublishedFeed() {
  const { t } = useT();
  const { items, isLoading, error } = useModrinthRecentApprovals(100);
  const feedItems = items.slice(0, 6);

  return (
    <div className="rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="space-y-0.5">
          <Heading level={2} className="border-b-0 pb-0 text-base font-semibold">
            {t('hero.recent.title')}
          </Heading>
          <Text variant="small" muted>
            {t('hero.recent.subtitle')}
          </Text>
        </div>
        <Link href="/approvals" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          {t('hero.recent.viewAll')}
        </Link>
      </div>

      {error ? (
        <Text variant="small" className="block p-4 text-destructive">
          {t('hero.recent.error', { message: error.message })}
        </Text>
      ) : (
        <div className="divide-y divide-border">
          {isLoading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-md" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
              ))
            : feedItems.map(({ hit, approvalDelayMs }) => (
                <RecentlyPublishedItem key={hit.project_id} hit={hit} approvalDelayMs={approvalDelayMs} />
              ))}
        </div>
      )}
    </div>
  );
}
