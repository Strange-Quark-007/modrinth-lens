import { cn } from 'cn';
import { ArrowUpRight, Box, Calendar, Download, Layers, User as UserIcon } from 'lucide-react';
import Image from 'next/image';

import { Heading } from '@/components/typography/heading';
import { MetaItem } from '@/components/typography/meta-item';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Paragraph } from '@/components/typography/paragraph';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MODRINTH_URL } from '@/constants/constants';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatRelativeTime } from '@/lib/format';
import type { User } from '@/types/modrinth';
import type { UserPortfolioStats } from '@/types/types';

interface UserHeaderProps {
  username: string;
  user?: User | null;
  stats: UserPortfolioStats;
  isLoading: boolean;
  nowMs?: number;
}

const AVATAR_CLASS = 'size-20 rounded-full';

export function UserHeader({ username, user, stats, isLoading, nowMs }: UserHeaderProps) {
  const { t, richT } = useT();

  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'flex shrink-0 items-center justify-center overflow-hidden border border-border bg-muted shadow-xs',
            AVATAR_CLASS
          )}
        >
          {isLoading ? (
            <Skeleton className={AVATAR_CLASS} />
          ) : user?.avatar_url ? (
            <Image src={user.avatar_url} alt="" width={80} height={80} unoptimized className="size-20 object-cover" />
          ) : (
            <UserIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          )}
        </div>

        <div className="flex min-h-20 min-w-0 flex-col justify-between gap-2">
          {isLoading ? (
            <>
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-4 w-72" />
              <Skeleton className="h-4 w-56" />
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Heading level={1} className="text-2xl font-semibold">
                  {user?.name || user?.username || username}
                </Heading>
                {user?.bio && <Paragraph className="max-w-2xl text-sm text-muted-foreground">{user.bio}</Paragraph>}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <MetaItem icon={Box} size="md">
                  {t('label.projectCount', { count: stats.totalProjects })}
                </MetaItem>
                <MetaItem icon={Download} size="md">
                  {richT('user.meta.downloads', {
                    count: formatCompactNumber(stats.totalDownloads),
                    n: (chunk) => <NumberTooltip value={stats.totalDownloads}>{chunk}</NumberTooltip>,
                  })}
                </MetaItem>
                <MetaItem icon={Layers} size="md">
                  {richT('user.meta.versions', {
                    count: formatCompactNumber(stats.totalVersions),
                    n: (chunk) => <NumberTooltip value={stats.totalVersions}>{chunk}</NumberTooltip>,
                  })}
                </MetaItem>
                {user?.created && (
                  <MetaItem icon={Calendar} size="md" title={formatDate(user.created)}>
                    {t('user.meta.joined', { time: formatRelativeTime(user.created, nowMs) })}
                  </MetaItem>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Button
        variant="outline"
        nativeButton={false}
        render={
          <a
            href={`${MODRINTH_URL}/user/${encodeURIComponent(user?.username ?? username)}`}
            target="_blank"
            rel="noopener noreferrer"
          />
        }
      >
        {t('label.viewOnModrinth')}
        <ArrowUpRight className="size-4" />
      </Button>
    </section>
  );
}
