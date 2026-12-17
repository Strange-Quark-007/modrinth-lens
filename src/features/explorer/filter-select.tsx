'use client';

import type { ReactNode } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/** Option rendered inside a {@link FilterSelect}. */
export interface FilterSelectOption<T extends string> {
  value: T;
  label: string;
}

interface FilterSelectProps<T extends string> {
  value: T;
  options: readonly FilterSelectOption<T>[];
  visibleOptions?: readonly FilterSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  label: string;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  header?: ReactNode;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Compact labeled select used by explorer filter controls.
 *
 * @param props - Select value, options, labels, and optional dropdown header.
 */
export function FilterSelect<T extends string>({
  value,
  options,
  visibleOptions = options,
  onChange,
  ariaLabel,
  label,
  disabled,
  className = 'w-52',
  contentClassName,
  header,
  onOpenChange,
}: FilterSelectProps<T>) {
  return (
    <Select
      modal={false}
      value={value}
      items={options}
      disabled={disabled}
      onOpenChange={onOpenChange}
      onValueChange={(next) => {
        if (next) {
          onChange(next as T);
        }
      }}
    >
      <SelectTrigger aria-label={ariaLabel} label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} className={contentClassName} header={header}>
        {visibleOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
