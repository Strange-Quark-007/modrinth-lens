'use client';

import { cn } from 'cn';
import { ArrowDown, ArrowUp, ArrowUpDown, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { PublicationTrackerItem } from '@/types/types';

export interface BucketProjectEntry {
  item: PublicationTrackerItem;
  delayMs: number;
}

interface BucketProjectsCardProps {
  label: string;
  color: string;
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

export function BucketProjectsCard({ label, color, entries, showType = false, onClose }: BucketProjectsCardProps) {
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
        aria-label={t('insights.publication.sortAria', { column: columnLabel })}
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
          <span className="font-mono text-xs text-muted-foreground">({entries.length})</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onClose}
          aria-label={t('insights.publication.bucketClose')}
        >
          <X className="size-3.5" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-border">
        <Table containerClassName="overflow-visible" aria-label={label}>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead aria-sort={getAriaSort('title')} className="h-9 py-2 pr-2">
                {renderSortButton('title', t('insights.publication.column.project'))}
              </TableHead>
              {showType && (
                <TableHead aria-sort={getAriaSort('type')} className="h-9 w-[120px] py-2 pr-2">
                  {renderSortButton('type', t('insights.publication.column.type'))}
                </TableHead>
              )}
              <TableHead aria-sort={getAriaSort('delay')} className="h-9 w-[96px] py-2 pl-2">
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
                  <TableCell className="py-2.5 pr-2">
                    <Link
                      href={`/project/${slug}`}
                      className="block truncate text-sm font-medium text-foreground hover:underline"
                    >
                      {item.hit.title}
                    </Link>
                  </TableCell>
                  {showType && (
                    <TableCell className="py-2.5 pr-2">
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
