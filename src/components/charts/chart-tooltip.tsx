import { cn } from 'cn';
import type { ReactNode } from 'react';

interface ChartTooltipCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function ChartTooltipCard({ title, subtitle, children, className }: ChartTooltipCardProps) {
  return (
    <div
      className={cn(
        'grid min-w-44 max-w-72 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl',
        className
      )}
    >
      <div className="font-medium">
        {title}
        {subtitle ? <div className="font-normal text-muted-foreground">{subtitle}</div> : null}
      </div>
      {children ? <div className="grid gap-1">{children}</div> : null}
    </div>
  );
}

interface ChartTooltipRowProps {
  label: string;
  value: ReactNode;
  color?: string;
  dashed?: boolean;
  numeric?: boolean;
}

export function ChartTooltipRow({ label, value, color, dashed = false, numeric = false }: ChartTooltipRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
        {color &&
          (dashed ? (
            <span
              className="inline-block w-3 border-t-2 border-dashed"
              style={{ borderColor: color }}
              aria-hidden="true"
            />
          ) : (
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
          ))}
        <span>{label}:</span>
      </span>
      <span
        className={cn(
          'min-w-0 text-right break-words text-foreground',
          numeric && 'font-mono font-medium tabular-nums'
        )}
      >
        {value}
      </span>
    </div>
  );
}
