import { cn } from 'cn';

import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';

interface InsightCardProps {
  label: string;
  value: string;
  valueCaption?: string;
  sublabel?: string;
  meta?: string;
  badge?: string;
  highlight?: boolean;
  title?: string;
  className?: string;
  isLoading?: boolean;
}

export function InsightCard({
  label,
  value,
  valueCaption,
  sublabel,
  meta,
  badge,
  highlight = false,
  title,
  className,
  isLoading = false,
}: InsightCardProps) {
  const hasFooter = isLoading || Boolean(sublabel) || Boolean(meta);

  return (
    <div
      title={title}
      className={cn(
        'rounded-lg border bg-card p-4 shadow-xs',
        highlight ? 'border-primary/40 ring-1 ring-primary/15' : 'border-border',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Text as="dt" variant="inherit" className="text-sm font-medium text-muted-foreground">
          {label}
        </Text>
        {badge && (
          <Text
            as="span"
            variant="inherit"
            className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
          >
            {badge}
          </Text>
        )}
      </div>
      <Text as="dd" variant="inherit" className="mt-1.5 flex items-baseline gap-2">
        {isLoading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <>
            <Text as="span" variant="inherit" className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {value}
            </Text>
            {valueCaption && (
              <Text variant="small" muted className="truncate text-xs">
                {valueCaption}
              </Text>
            )}
          </>
        )}
      </Text>
      {hasFooter && (
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
          {isLoading ? (
            <Skeleton className="h-3.5 w-28" />
          ) : (
            <>
              {sublabel && (
                <Text variant="small" muted className="text-xs leading-snug">
                  {sublabel}
                </Text>
              )}
              {meta && (
                <Text variant="small" muted className="shrink-0 font-mono text-xs leading-snug">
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
