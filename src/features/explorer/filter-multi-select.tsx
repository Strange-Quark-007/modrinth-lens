'use client';

import { cn } from 'cn';
import { Check } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
} from '@/components/ui/select';

import type { FilterSelectOption } from './filter-select';

const ALL_SENTINEL = '__all__';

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
 * Compact labeled multi-select with an All option, optional groups, and hover checkmark preview.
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

  const hasGroups = visibleOptions.some((opt) => opt.group !== undefined);
  const groupedSections: { group: string | undefined; items: FilterSelectOption<T>[] }[] = [];

  if (hasGroups) {
    const byGroup = new Map<string | undefined, FilterSelectOption<T>[]>();
    for (const option of visibleOptions) {
      const list = byGroup.get(option.group);
      if (list) {
        list.push(option);
      } else {
        byGroup.set(option.group, [option]);
      }
    }
    for (const [group, items] of byGroup) {
      groupedSections.push({ group, items });
    }
  }

  const selectItems = [{ value: ALL_SENTINEL, label: placeholder }, ...options];
  const selectValue: string[] = value.length === 0 ? [ALL_SENTINEL] : [...value];

  function handleValueChange(next: string[]) {
    const clickedAll = next.includes(ALL_SENTINEL) && value.length > 0;
    if (clickedAll) {
      onChange([]);
      return;
    }
    onChange(next.filter((item) => item !== ALL_SENTINEL) as T[]);
  }

  function renderCheckIndicator(checked: boolean) {
    return (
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
    );
  }

  function renderOption(option: FilterSelectOption<T>) {
    const checked = value.includes(option.value);
    return (
      <SelectItem key={option.value} value={option.value} showIndicator={false} className="pr-8">
        <span className="truncate">{option.label}</span>
        {renderCheckIndicator(checked)}
      </SelectItem>
    );
  }

  return (
    <Select
      modal={false}
      multiple
      value={selectValue}
      items={selectItems}
      disabled={disabled}
      onOpenChange={onOpenChange}
      onValueChange={(next) => handleValueChange(next ?? [])}
    >
      <SelectTrigger aria-label={ariaLabel} label={label} className={cn('data-placeholder:text-foreground', className)}>
        <span data-slot="select-value" className="block min-w-0 flex-1 truncate text-left text-foreground">
          {displayValue}
        </span>
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false} className={contentClassName} header={header}>
        <SelectItem value={ALL_SENTINEL} showIndicator={false} className="pr-8">
          <span className="truncate">{placeholder}</span>
          {renderCheckIndicator(value.length === 0)}
        </SelectItem>
        {visibleOptions.length > 0 && <SelectSeparator />}
        {hasGroups
          ? groupedSections.map((section, idx) => (
              <Fragment key={section.group ?? idx}>
                {idx > 0 && <SelectSeparator />}
                <SelectGroup>
                  {section.group && <SelectLabel>{section.group}</SelectLabel>}
                  {section.items.map(renderOption)}
                </SelectGroup>
              </Fragment>
            ))
          : visibleOptions.map(renderOption)}
      </SelectContent>
    </Select>
  );
}
