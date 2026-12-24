'use client';

import Link from 'next/link';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { useModrinthPublicationTracker } from '@/hooks/modrinth/useLivePublicationTracker';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';

import { RecentlyPublishedItem, RecentlyPublishedSkeleton } from './recently-published-item';

const FEED_COUNT = 5;

export function RecentlyPublishedFeed() {
  const { t, richT } = useT();
  const { items, isLoading, error } = useModrinthPublicationTracker(100);
  const nowMs = useNowMs();

  const feedItems = items.slice(0, FEED_COUNT);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between border-b border-border bg-secondary px-4 py-3">
        <Heading level={2} className="border-b-0 pb-0 text-base font-semibold">
          {t('label.recentlyPublished')}
        </Heading>
        <Link href="/explorer" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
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
            ? Array.from({ length: FEED_COUNT }).map((_, idx) => <RecentlyPublishedSkeleton key={idx} />)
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
