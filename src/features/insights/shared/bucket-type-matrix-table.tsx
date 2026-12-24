'use client';

import { cn } from 'cn';
import { BarChart3, Table2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PROJECT_TYPE_COLORS } from '@/features/insights/project-type-colors';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatFullNumber, formatPercent } from '@/lib/format';
import type { BaseProjectType, ProjectTypeFilter } from '@/types/types';

export type ChartViewMode = 'chart' | 'table';

interface ChartViewToggleProps {
  value: ChartViewMode;
  onChange: (next: ChartViewMode) => void;
}

/** Compact segmented toggle between chart and breakdown table views. */
export function ChartViewToggle({ value, onChange }: ChartViewToggleProps) {
  const { t } = useT();

  return (
    <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
      <Button
        type="button"
        size="xs"
        variant={value === 'chart' ? 'secondary' : 'ghost'}
        onClick={() => onChange('chart')}
        className="gap-1.5"
      >
        <BarChart3 className="size-3.5" aria-hidden="true" />
        <span>{t('insights.view.chart')}</span>
      </Button>
      <Button
        type="button"
        size="xs"
        variant={value === 'table' ? 'secondary' : 'ghost'}
        onClick={() => onChange('table')}
        className="gap-1.5"
      >
        <Table2 className="size-3.5" aria-hidden="true" />
        <span>{t('insights.view.table')}</span>
      </Button>
    </div>
  );
}

export interface BucketTypeMatrixRow<K extends string = string> {
  key: K;
  label: string;
  color: string;
  totalCount: number;
  sharePercent: number;
  byType: Partial<Record<BaseProjectType, number | null>>;
}

interface BucketTypeMatrixTableProps<K extends string> {
  rows: BucketTypeMatrixRow<K>[];
  selectedKey?: K | null;
  selectedType?: ProjectTypeFilter;
  onSelectCell?: (key: K, type: ProjectTypeFilter) => void;
  isLoadingMatrix?: boolean;
  ariaLabel: string;
}

/** Cross-tabulated table showing bucket counts alongside every project type. */
export function BucketTypeMatrixTable<K extends string>({
  rows,
  selectedKey = null,
  selectedType = 'all',
  onSelectCell,
  isLoadingMatrix = false,
  ariaLabel,
}: BucketTypeMatrixTableProps<K>) {
  const { t } = useT();

  return (
    <div className="overflow-x-auto">
      <Table aria-label={ariaLabel}>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-32">{t('insights.table.bucket')}</TableHead>
            <TableHead className="text-right">{t('insights.table.total')}</TableHead>
            {BASE_PROJECT_TYPES.map((type) => (
              <TableHead key={type} className="text-right whitespace-nowrap">
                <span className="inline-flex items-center justify-end gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: PROJECT_TYPE_COLORS[type] }}
                  />
                  <span>{t(`categories.${type}`)}</span>
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const isRowSelected = selectedKey === row.key;
            const rowClickable = Boolean(onSelectCell) && row.totalCount > 0;
            const isAllCellSelected = isRowSelected && selectedType === 'all';
            return (
              <TableRow key={row.key} data-state={isRowSelected ? 'selected' : undefined}>
                <TableCell
                  onClick={rowClickable ? () => onSelectCell?.(row.key, 'all') : undefined}
                  className={cn('font-medium whitespace-nowrap', rowClickable && 'cursor-pointer')}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span>{row.label}</span>
                  </span>
                </TableCell>
                <TableCell
                  onClick={rowClickable ? () => onSelectCell?.(row.key, 'all') : undefined}
                  className={cn(
                    'text-right font-mono tabular-nums whitespace-nowrap',
                    rowClickable && 'cursor-pointer hover:bg-muted/60',
                    isAllCellSelected && 'bg-primary/10 font-semibold'
                  )}
                  title={formatFullNumber(row.totalCount)}
                >
                  <span className="font-medium text-foreground">{formatCompactNumber(row.totalCount)}</span>
                  <span className="ml-1 text-xs text-muted-foreground">({formatPercent(row.sharePercent)})</span>
                </TableCell>
                {BASE_PROJECT_TYPES.map((type) => {
                  const typeCount = row.byType[type] ?? null;
                  if (isLoadingMatrix && typeCount === null) {
                    return (
                      <TableCell key={type} className="text-right">
                        <Skeleton className="ml-auto h-4 w-12" />
                      </TableCell>
                    );
                  }
                  if (typeCount === null) {
                    return (
                      <TableCell key={type} className="text-right font-mono text-muted-foreground">
                        —
                      </TableCell>
                    );
                  }
                  const typeShare = row.totalCount > 0 ? (typeCount / row.totalCount) * 100 : 0;
                  const cellClickable = Boolean(onSelectCell) && typeCount > 0;
                  const isCellSelected = isRowSelected && selectedType === type;
                  return (
                    <TableCell
                      key={type}
                      onClick={cellClickable ? () => onSelectCell?.(row.key, type) : undefined}
                      className={cn(
                        'text-right font-mono tabular-nums whitespace-nowrap',
                        cellClickable && 'cursor-pointer hover:bg-muted/60',
                        isCellSelected && 'bg-primary/10 font-semibold text-foreground'
                      )}
                      title={`${formatFullNumber(typeCount)} (${formatPercent(typeShare)})`}
                    >
                      <span>{formatCompactNumber(typeCount)}</span>
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
