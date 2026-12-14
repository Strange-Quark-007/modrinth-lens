import { cn } from 'cn';
import type { ReactNode } from 'react';

import { formatCompactNumber, formatFullNumber } from '@/lib/format';

interface NumberTooltipProps {
  value: number | null | undefined;
  children?: ReactNode;
  className?: string;
}

/**
 * Renders an abbreviated count and shows the full grouped number on hover.
 * Pass `children` when the abbreviated text is part of a larger translated string.
 */
export function NumberTooltip({ value, children, className }: NumberTooltipProps) {
  const compact = children ?? formatCompactNumber(value);
  const full = formatFullNumber(value);

  if (value === null || value === undefined || Number.isNaN(value) || full === compact) {
    return <span className={className}>{compact}</span>;
  }

  return (
    <span
      title={full}
      aria-label={full}
      className={cn(
        'cursor-help underline-offset-2 hover:underline hover:decoration-dotted hover:decoration-muted-foreground',
        className
      )}
    >
      {compact}
    </span>
  );
}
