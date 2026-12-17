'use client';

import { cn } from 'cn';
import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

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
  isLoading?: boolean;
  skeletonClassName?: string;
  className?: string;
}

export function ChartPanel({
  children,
  header,
  footer,
  isLoading = false,
  skeletonClassName = 'h-[240px] w-full rounded-md',
  className,
}: ChartPanelProps) {
  return (
    <div className={cn('space-y-4 rounded-lg border border-border bg-card p-5 shadow-xs', className)}>
      {header}
      {isLoading ? <Skeleton className={skeletonClassName} /> : children}
      {footer}
    </div>
  );
}
