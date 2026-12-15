import { cn } from 'cn';
import type { ReactNode } from 'react';

import { formatCompactNumber, formatFullNumber } from '@/lib/format';

import { Text } from './text';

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
    return (
      <Text as="span" variant="inherit" className={cn('font-medium', className)}>
        {compact}
      </Text>
    );
  }

  return (
    <Text
      as="span"
      variant="inherit"
      title={full}
      aria-label={full}
      className={cn(
        'cursor-help font-medium underline-offset-2 hover:underline hover:decoration-dotted hover:decoration-muted-foreground',
        className
      )}
    >
      {compact}
    </Text>
  );
}
