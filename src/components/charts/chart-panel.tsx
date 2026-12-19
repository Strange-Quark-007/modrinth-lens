'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import type { CsvExportConfig } from '@/lib/csv';

import { ExportCsvButton } from './export-csv-button';

/** Shared axis tick styling for charts. */
export const CHART_AXIS_TICK = { fontSize: 12 } as const;

/** Shared label-list class names for charts. */
export const CHART_LABEL_LIST_CLASS = 'fill-foreground/75 font-mono text-xs';

/** Shared tooltip cursor styling for charts. */
export const CHART_TOOLTIP_CURSOR = { fill: 'var(--muted)', opacity: 0.35 } as const;

interface ChartPanelProps {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  exportCsv?: CsvExportConfig;
  isLoading?: boolean;
  skeletonClassName?: string;
  className?: string;
}

export function ChartPanel({
  children,
  header,
  footer,
  exportCsv,
  isLoading = false,
  skeletonClassName = 'h-[240px] w-full rounded-md',
  className,
}: ChartPanelProps) {
  const headerNode =
    header || exportCsv ? (
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">{header}</div>
        {exportCsv && <ExportCsvButton config={exportCsv} disabled={isLoading} />}
      </div>
    ) : null;

  return (
    <div className={cn('space-y-4 rounded-lg border border-border bg-card p-5 shadow-xs', className)}>
      {headerNode}
      {isLoading ? <Skeleton className={skeletonClassName} /> : children}
      {footer}
    </div>
  );
}
