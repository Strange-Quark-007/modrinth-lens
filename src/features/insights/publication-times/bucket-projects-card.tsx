'use client';

import { cn } from 'cn';
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PROJECT_TYPE_COLORS } from '@/features/insights/project-type-colors';
import { useT } from '@/i18n/utils';
import { formatDurationMs, formatFullNumber } from '@/lib/format';
import type { BaseProjectType, PublicationTrackerItem } from '@/types/types';

/** One project entry shown inside a publication-delay bucket card. */
export interface BucketProjectEntry {
  item: PublicationTrackerItem;
  delayMs: number;
}

export interface BucketTypeBreakdownItem {
  type: string;
  count: number;
}

interface BucketProjectsCardProps {
  label: string;
  color: string;
  totalCount: number;
  sharePercent: number;
  typeCounts?: BucketTypeBreakdownItem[];
  entries: BucketProjectEntry[];
  showType?: boolean;
  onClose: () => void;
}

type SortKey = 'title' | 'type' | 'delay';
type SortDirection = 'asc' | 'desc';

interface SortState {
  key: SortKey;
  direction: SortDirection;
}

function getSortIcon(isActive: boolean, direction: SortDirection) {
  if (!isActive) {
    return ArrowUpDown;
  }
  return direction === 'asc' ? ArrowUp : ArrowDown;
}

function getTypeLabel(types: readonly string[] | undefined, fallback: string): string {
  const list = types?.length ? types : [fallback];
  return list.map(getPlatformLabel).join(' · ');
}

export function BucketProjectsCard({
  label,
  color,
  totalCount,
  sharePercent,
  typeCounts = [],
  entries,
  showType = false,
  onClose,
}: BucketProjectsCardProps) {
  const { t } = useT();
  const [sort, setSort] = useState<SortState>({ key: 'delay', direction: 'asc' });

  const sortedEntries = useMemo(() => {
    const activeKey = sort.key === 'type' && !showType ? 'delay' : sort.key;

    return [...entries].sort((a, b) => {
      const aTitle = a.item.hit.title;
      const bTitle = b.item.hit.title;

      let primary = 0;
      if (activeKey === 'delay') {
        primary = a.delayMs - b.delayMs;
      } else if (activeKey === 'title') {
        primary = aTitle.localeCompare(bTitle);
      } else {
        primary = getTypeLabel(a.item.hit.all_project_types, a.item.hit.project_type).localeCompare(
          getTypeLabel(b.item.hit.all_project_types, b.item.hit.project_type)
        );
      }

      if (primary !== 0) {
        return sort.direction === 'asc' ? primary : -primary;
      }

      return activeKey === 'delay' ? aTitle.localeCompare(bTitle) : a.delayMs - b.delayMs;
    });
  }, [entries, showType, sort]);

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: 'asc' }
    );
  }

  function renderSortButton(key: SortKey, columnLabel: string, align: 'left' | 'right' = 'left') {
    const isActive = sort.key === key;
    const SortIcon = getSortIcon(isActive, sort.direction);

    return (
      <button
        type="button"
        onClick={() => toggleSort(key)}
        aria-label={t('aria.sortByColumn', { column: columnLabel })}
        className={cn(
          'inline-flex w-full items-center gap-1 text-xs font-medium transition-colors hover:text-foreground',
          align === 'right' ? 'justify-end' : 'justify-start',
          isActive ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        {columnLabel}
        <SortIcon className="size-3 shrink-0" aria-hidden="true" />
      </button>
    );
  }

  function getAriaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (sort.key !== key) {
      return 'none';
    }
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  return (
    <div className="flex max-h-80 flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-xs lg:h-0 lg:min-h-full lg:max-h-none">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span>{label}</span>
          <span className="font-mono text-xs text-muted-foreground">
            ({formatFullNumber(totalCount)} · {sharePercent}%)
          </span>
        </div>
        <Button type="button" variant="ghost" size="xs" onClick={onClose} aria-label={t('label.clearSelection')}>
          <X className="size-4" />
        </Button>
      </div>

      {showType && typeCounts.length > 1 && (
        <div className="flex shrink-0 flex-wrap gap-1.5">
          {typeCounts.map((item) => {
            const typeColor = PROJECT_TYPE_COLORS[item.type as BaseProjectType] ?? 'var(--muted-foreground)';
            const typeShare = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
            return (
              <span
                key={item.type}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs"
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: typeColor }}
                />
                <span className="text-muted-foreground">{getPlatformLabel(item.type)}</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {formatFullNumber(item.count)}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">({typeShare}%)</span>
              </span>
            );
          })}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto border-t border-border">
        <Table containerClassName="overflow-visible" className="table-fixed" aria-label={label}>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead
                aria-sort={getAriaSort('title')}
                className={cn('h-9 py-2 pr-2', showType ? 'w-[44%]' : 'w-[68%]')}
              >
                {renderSortButton('title', t('insights.publication.column.project'))}
              </TableHead>
              {showType && (
                <TableHead aria-sort={getAriaSort('type')} className="h-9 w-[28%] py-2 pr-2">
                  {renderSortButton('type', t('insights.publication.column.type'))}
                </TableHead>
              )}
              <TableHead
                aria-sort={getAriaSort('delay')}
                className={cn('h-9 py-2 pl-2', showType ? 'w-[28%]' : 'w-[32%]')}
              >
                {renderSortButton('delay', t('insights.publication.column.time'), 'right')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedEntries.map(({ item, delayMs }) => {
              const slug = encodeURIComponent(item.hit.slug || item.hit.project_id);
              const typeLabel = getTypeLabel(item.hit.all_project_types, item.hit.project_type);

              return (
                <TableRow key={item.hit.project_id} className="align-middle">
                  <TableCell className="max-w-0 overflow-hidden py-2.5 pr-2">
                    <Link
                      href={`/project/${slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-w-0 items-center gap-1 text-sm font-medium text-foreground hover:underline"
                    >
                      <span className="min-w-0 truncate">{item.hit.title}</span>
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
                  <TableCell className="w-[96px] py-2.5 pl-2 text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {formatDurationMs(delayMs)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
