import { cn } from 'cn';
import type { ReactNode } from 'react';

import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';

interface InsightCardProps {
  label: string;
  badge?: string;
  value: ReactNode;
  valueCaption?: ReactNode;
  sublabel?: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  highlight?: boolean;
  className?: string;
  isLoading?: boolean;
}

export function InsightCard({
  label,
  badge,
  value,
  valueCaption,
  sublabel,
  meta,
  footer,
  highlight = false,
  className,
  isLoading = false,
}: InsightCardProps) {
  const hasFooter = footer !== undefined || isLoading || Boolean(sublabel) || Boolean(meta);

  return (
    <div
      className={cn(
        'rounded-lg border bg-card p-4 shadow-xs',
        highlight ? 'border-primary/40 ring-1 ring-primary/15' : 'border-border',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <dt className="text-sm font-semibold text-muted-foreground">
          {isLoading && !label ? <Skeleton className="my-0.5 h-4 w-24" /> : label}
        </dt>
        {badge && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">{badge}</span>
        )}
      </div>
      <dd className="mt-1.5 flex items-baseline gap-2">
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <>
            <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">{value}</span>
            {valueCaption && (
              <Text variant="small" muted className="truncate text-sm">
                {valueCaption}
              </Text>
            )}
          </>
        )}
      </dd>
      {hasFooter && (
        <div
          className={cn(
            'mt-2 border-t border-border pt-2',
            footer === undefined && 'flex items-center justify-between gap-2'
          )}
        >
          {footer !== undefined ? (
            footer
          ) : isLoading ? (
            <Skeleton className="h-4 w-28" />
          ) : (
            <>
              {sublabel && (
                <Text variant="small" muted className="text-xs leading-4">
                  {sublabel}
                </Text>
              )}
              {meta && (
                <Text variant="small" muted className="shrink-0 font-mono text-xs leading-4">
                  {meta}
                </Text>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
