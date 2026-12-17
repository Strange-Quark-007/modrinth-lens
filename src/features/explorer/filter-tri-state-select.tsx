'use client';

import { cn } from 'cn';
import { Ban, Check, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import type { FilterSelectOption } from './filter-select';

function formatTriStateSummary<T extends string>(
  include: readonly T[],
  exclude: readonly T[],
  options: readonly FilterSelectOption<T>[],
  placeholder: string
): string {
  if (include.length === 0 && exclude.length === 0) {
    return placeholder;
  }

  const labelFor = (val: T) => options.find((opt) => opt.value === val)?.label ?? val;
  const parts: string[] = [];

  if (include.length > 0) {
    const first = labelFor(include[0]);
    parts.push(include.length > 1 ? `${first} (+${include.length - 1})` : first);
  }
  if (exclude.length > 0) {
    const first = `-${labelFor(exclude[0])}`;
    parts.push(exclude.length > 1 ? `${first} (+${exclude.length - 1})` : first);
  }

  return parts.join(', ');
}

interface TriStateOptionRowProps {
  label: string;
  isIncluded: boolean;
  isExcluded: boolean;
  onToggleInclude: () => void;
  onToggleExclude: () => void;
}

function TriStateOptionRow({
  label,
  isIncluded,
  isExcluded,
  onToggleInclude,
  onToggleExclude,
}: TriStateOptionRowProps) {
  return (
    <div className="group/row flex items-center gap-1 rounded-sm pr-1 hover:bg-accent hover:text-accent-foreground">
      <button
        type="button"
        aria-pressed={isIncluded}
        onClick={onToggleInclude}
        className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 py-1.5 pl-2 text-left text-sm outline-none"
      >
        <span className={cn('truncate', isExcluded && 'text-destructive line-through decoration-destructive/60')}>
          {label}
        </span>
        <Check
          className={cn(
            'size-4 shrink-0 transition-opacity',
            isIncluded ? 'text-foreground opacity-100' : 'text-accent-foreground opacity-0 group-hover/row:opacity-70'
          )}
        />
      </button>
      <button
        type="button"
        aria-label={isExcluded ? `Remove exclusion for ${label}` : `Exclude ${label}`}
        title={isExcluded ? 'Remove exclusion' : `Exclude ${label}`}
        aria-pressed={isExcluded}
        onClick={onToggleExclude}
        className={cn(
          'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-all outline-none',
          isExcluded
            ? 'bg-destructive/15 text-destructive opacity-100'
            : 'text-muted-foreground opacity-0 group-hover/row:opacity-100 hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100'
        )}
      >
        <Ban className="size-3.5" />
      </button>
    </div>
  );
}

interface FilterTriStateSelectProps<T extends string> {
  include: readonly T[];
  exclude: readonly T[];
  options: readonly FilterSelectOption<T>[];
  visibleOptions?: readonly FilterSelectOption<T>[];
  onChange: (nextInclude: T[], nextExclude: T[]) => void;
  ariaLabel: string;
  label: string;
  placeholder: string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  header?: ReactNode;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Compact labeled include/exclude multi-select with explicit row include and deny actions.
 *
 * @param props - Included/excluded values, options, labels, and optional dropdown header.
 */
export function FilterTriStateSelect<T extends string>({
  include,
  exclude,
  options,
  visibleOptions = options,
  onChange,
  ariaLabel,
  label,
  placeholder,
  disabled,
  className = 'w-52',
  contentClassName,
  header,
  onOpenChange,
}: FilterTriStateSelectProps<T>) {
  const displayValue = formatTriStateSummary(include, exclude, options, placeholder);

  function toggleInclude(val: T) {
    if (include.includes(val)) {
      onChange(
        include.filter((v) => v !== val),
        [...exclude]
      );
      return;
    }
    onChange(
      [...include, val],
      exclude.filter((v) => v !== val)
    );
  }

  function toggleExclude(val: T) {
    if (exclude.includes(val)) {
      onChange(
        [...include],
        exclude.filter((v) => v !== val)
      );
      return;
    }
    onChange(
      include.filter((v) => v !== val),
      [...exclude, val]
    );
  }

  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(
          'flex h-9 w-fit min-w-0 cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-md border border-input bg-card py-2 pr-2 pl-2.5 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
      >
        <span className="shrink-0 text-muted-foreground">{label}:</span>
        <span className="block min-w-0 flex-1 truncate text-left text-foreground">{displayValue}</span>
        <ChevronDown className="pointer-events-none size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className={cn('flex max-h-80 w-(--anchor-width) min-w-52 flex-col overflow-hidden p-0', contentClassName)}
      >
        {header}
        <div className="min-h-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto p-1">
          {visibleOptions.map((option) => (
            <TriStateOptionRow
              key={option.value}
              label={option.label}
              isIncluded={include.includes(option.value)}
              isExcluded={exclude.includes(option.value)}
              onToggleInclude={() => toggleInclude(option.value)}
              onToggleExclude={() => toggleExclude(option.value)}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
