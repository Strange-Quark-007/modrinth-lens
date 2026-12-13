'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthPublicationTracker } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';

import { RecentlyPublishedItem } from './recently-published-item';

export function RecentlyPublishedFeed() {
  const { t, richT } = useT();
  const { items, isLoading, error } = useModrinthPublicationTracker(100);
  const { data: nowMs } = useQuery({
    queryKey: ['client-now'],
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });
  const feedItems = items.slice(0, 5);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between border-b border-border bg-secondary px-4 py-3">
        <Heading level={2} className="border-b-0 pb-0 text-base font-semibold">
          {t('hero.recent.title')}
        </Heading>
        <Link href="/explorer" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          <Text as="span" variant="inherit">
            {t('hero.recent.viewAll')}
          </Text>
        </Link>
      </div>

      {error ? (
        <Text variant="small" className="block p-4 text-destructive">
          {t('hero.recent.error', { message: error.message })}
        </Text>
      ) : (
        <div className="divide-y divide-border">
          {isLoading
            ? Array.from({ length: 5 }).map((_, idx) => (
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
            : feedItems.map(({ hit, project, approvalDelayMs }) => (
                <RecentlyPublishedItem
                  key={hit.project_id}
                  hit={hit}
                  approvedAt={project?.approved}
                  approvalDelayMs={approvalDelayMs}
                  nowMs={nowMs}
                />
              ))}
        </div>
      )}

      <div className="border-t border-border bg-secondary px-4 py-2.5">
        <Text variant="small" muted className="text-sm">
          {richT('hero.recent.note', { classNames: { strong: 'font-medium text-foreground' } })}
        </Text>
      </div>
    </div>
  );
}
