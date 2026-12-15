'use client';

import { ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatFullNumber } from '@/lib/format';
import type { SearchResults } from '@/types/modrinth';

type BucketProject = SearchResults['hits'][number];

interface ProjectsBucketCardProps {
  label: string;
  count: number;
  color: string;
  projects: BucketProject[];
  totalCount: number;
  showType?: boolean;
  isLoading: boolean;
  error: Error | null;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onClose: () => void;
}

export function ProjectsBucketCard({
  label,
  count,
  color,
  projects,
  totalCount,
  showType = false,
  isLoading,
  error,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onClose,
}: ProjectsBucketCardProps) {
  const { t } = useT();

  return (
    <div className="flex max-h-80 flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-xs lg:h-0 lg:max-h-none lg:min-h-full">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span className="truncate">{label}</span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">({formatCompactNumber(count)})</span>
        </div>
        <Button type="button" variant="ghost" size="xs" onClick={onClose} aria-label={t('label.clearSelection')}>
          <X className="size-4" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto border-t border-border">
        {error ? (
          <Text variant="small" className="block p-3 text-destructive">
            {t('insights.downloadTiers.projectsError', { message: error.message })}
          </Text>
        ) : isLoading ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-7 w-full rounded-sm" />
            ))}
          </div>
        ) : (
          <Table containerClassName="overflow-visible" className="table-fixed" aria-label={label}>
            <TableHeader className="sticky top-0 z-10 bg-card">
              <TableRow>
                <TableHead className={showType ? 'h-9 w-[44%] py-2 pr-2' : 'h-9 w-[68%] py-2 pr-2'}>
                  {t('insights.publication.column.project')}
                </TableHead>
                {showType && (
                  <TableHead className="h-9 w-[28%] py-2 pr-2">{t('insights.publication.column.type')}</TableHead>
                )}
                <TableHead
                  className={showType ? 'h-9 w-[28%] py-2 pl-2 text-right' : 'h-9 w-[32%] py-2 pl-2 text-right'}
                >
                  {t('insights.downloadTiers.downloads')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => {
                const slug = encodeURIComponent(project.slug || project.project_id);
                const typeLabel = (
                  project.all_project_types?.length ? project.all_project_types : [project.project_type]
                )
                  .map(getPlatformLabel)
                  .join(' · ');

                return (
                  <TableRow key={project.project_id} className="align-middle">
                    <TableCell className="max-w-0 overflow-hidden py-2.5 pr-2">
                      <Link
                        href={`/project/${slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex min-w-0 items-center gap-1 text-sm font-medium text-foreground hover:underline"
                      >
                        <span className="min-w-0 truncate">{project.title}</span>
                        <ArrowUpRight
                          className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                          aria-hidden="true"
                        />
                      </Link>
                    </TableCell>
                    {showType && (
                      <TableCell className="overflow-hidden py-2.5 pr-2">
                        <Badge
                          variant="outline"
                          title={typeLabel}
                          className="max-w-full truncate bg-card px-1.5 py-0 text-[11px]"
                        >
                          {typeLabel}
                        </Badge>
                      </TableCell>
                    )}
                    <TableCell className="py-2.5 pl-2 text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {formatFullNumber(project.downloads)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {!error && !isLoading && (
        <div className="flex shrink-0 items-center justify-between gap-2">
          <Text variant="small" muted className="text-xs">
            {t('insights.downloadTiers.showing', {
              loaded: formatCompactNumber(projects.length),
              total: formatCompactNumber(totalCount),
            })}
          </Text>
          {hasNextPage && (
            <Button type="button" variant="outline" size="xs" onClick={onLoadMore} disabled={isFetchingNextPage}>
              {isFetchingNextPage ? t('label.loading') : t('label.loadMore')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
