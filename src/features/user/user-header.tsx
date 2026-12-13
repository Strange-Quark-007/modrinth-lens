import { ArrowUpRight, Box, Calendar, Download, Layers, User as UserIcon } from 'lucide-react';
import Image from 'next/image';

import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MODRINTH_URL } from '@/constants/constants';
import type { UserPortfolioStats } from '@/hooks/modrinth/useUserPortfolio';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatDate, formatRelativeTime } from '@/lib/format';
import type { User } from '@/types/modrinth';

interface UserHeaderProps {
  username: string;
  user?: User | null;
  stats: UserPortfolioStats;
  isLoading: boolean;
  nowMs?: number;
}

export function UserHeader({ username, user, stats, isLoading, nowMs }: UserHeaderProps) {
  const { t } = useT();

  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted shadow-xs">
          {isLoading ? (
            <Skeleton className="size-20 rounded-full" />
          ) : user?.avatar_url ? (
            <Image src={user.avatar_url} alt="" width={80} height={80} unoptimized className="size-20 object-cover" />
          ) : (
            <UserIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1.5">
          {isLoading ? (
            <>
              <Skeleton className="h-7 w-44" />
              <Skeleton className="h-4 w-72" />
              <Skeleton className="h-4 w-56" />
            </>
          ) : (
            <>
              <Heading level={1} className="text-2xl font-semibold">
                {user?.name || user?.username || username}
              </Heading>
              {user?.bio && <Paragraph className="max-w-2xl text-sm text-muted-foreground">{user.bio}</Paragraph>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                <Text as="span" variant="inherit" className="inline-flex items-center gap-1.5">
                  <Box className="size-3.5" aria-hidden="true" />
                  {t('user.meta.projects', { count: stats.totalProjects })}
                </Text>
                <Text as="span" variant="inherit" className="inline-flex items-center gap-1.5">
                  <Download className="size-3.5" aria-hidden="true" />
                  {t('user.meta.downloads', { count: formatCompactNumber(stats.totalDownloads) })}
                </Text>
                <Text as="span" variant="inherit" className="inline-flex items-center gap-1.5">
                  <Layers className="size-3.5" aria-hidden="true" />
                  {t('user.meta.versions', { count: formatCompactNumber(stats.totalVersions) })}
                </Text>
                {user?.created && (
                  <Text
                    as="span"
                    variant="inherit"
                    title={formatDate(user.created)}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {t('user.meta.joined', { time: formatRelativeTime(user.created, nowMs) })}
                  </Text>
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
        <Text as="span" variant="inherit">
          {t('user.viewOnModrinth')}
        </Text>
        <ArrowUpRight className="size-4" />
      </Button>
    </section>
  );
}
