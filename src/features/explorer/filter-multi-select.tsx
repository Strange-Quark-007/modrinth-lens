'use client';

import { cn } from 'cn';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';

import type { FilterSelectOption } from './filter-select';

interface FilterMultiSelectProps<T extends string> {
  value: readonly T[];
  options: readonly FilterSelectOption<T>[];
  visibleOptions?: readonly FilterSelectOption<T>[];
  onChange: (value: T[]) => void;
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
 * Compact labeled multi-select with hover checkmark preview.
 *
 * @param props - Selected values, options, labels, and optional dropdown header.
 */
export function FilterMultiSelect<T extends string>({
  value,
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
}: FilterMultiSelectProps<T>) {
  const firstLabel =
    value.length > 0 ? (options.find((opt) => opt.value === value[0])?.label ?? value[0]) : placeholder;
  const displayValue = value.length > 1 ? `${firstLabel} (+${value.length - 1})` : firstLabel;

  return (
    <Select
      modal={false}
      multiple
      value={[...value]}
      items={options}
      disabled={disabled}
      onOpenChange={onOpenChange}
      onValueChange={(next) => onChange((next ?? []) as T[])}
    >
      <SelectTrigger aria-label={ariaLabel} label={label} className={cn('data-placeholder:text-foreground', className)}>
        <span data-slot="select-value" className="block min-w-0 flex-1 truncate text-left text-foreground">
          {displayValue}
        </span>
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} className={contentClassName} header={header}>
        {visibleOptions.map((option) => {
          const checked = value.includes(option.value);
          return (
            <SelectItem key={option.value} value={option.value} showIndicator={false} className="pr-8">
              <span className="truncate">{option.label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute right-2 flex size-4 items-center justify-center transition-opacity',
                  checked
                    ? 'text-foreground opacity-100'
                    : 'text-accent-foreground opacity-0 group-hover/select-item:opacity-70 group-focus/select-item:opacity-70'
                )}
              >
                <Check className="size-4" />
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
