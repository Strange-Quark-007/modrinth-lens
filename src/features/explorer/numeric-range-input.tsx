'use client';

import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { useT } from '@/i18n/utils';

import type { NumericFilter } from './custom-filters';

interface NumericRangeInputProps {
  label: string;
  filter: NumericFilter | null;
  onChange: (next: NumericFilter | null) => void;
}

/**
 * Two-input min/max control for numeric explorer filters.
 *
 * @param props - Field label, current filter, and change handler.
 */
export function NumericRangeInput({ label, filter, onChange }: NumericRangeInputProps) {
  const { t } = useT();
  const [min, setMin] = useState(filter?.min ?? '');
  const [max, setMax] = useState(filter?.max ?? '');
  const [prevFilter, setPrevFilter] = useState(filter);

  if (filter !== prevFilter) {
    setPrevFilter(filter);
    setMin(filter?.min ?? '');
    setMax(filter?.max ?? '');
  }

  function commit(nextMin: string, nextMax: string) {
    onChange(nextMin.trim() || nextMax.trim() ? { min: nextMin, max: nextMax } : null);
  }

  return (
    <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-card px-2.5 text-sm shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      <span className="shrink-0 pr-1 text-muted-foreground">{label}:</span>
      <span className="shrink-0 text-xs text-muted-foreground">{t('explorer.advanced.min')}</span>
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={min}
        onChange={(e) => {
          setMin(e.target.value);
          commit(e.target.value, max);
        }}
        aria-label={`${label} ${t('explorer.advanced.min')}`}
        className="h-7 w-28 rounded-sm border-0 bg-muted/50 px-2 shadow-none focus-visible:ring-0"
      />
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <span className="shrink-0 text-xs text-muted-foreground">{t('explorer.advanced.max')}</span>
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={max}
        onChange={(e) => {
          setMax(e.target.value);
          commit(min, e.target.value);
        }}
        aria-label={`${label} ${t('explorer.advanced.max')}`}
        className="h-7 w-28 rounded-sm border-0 bg-muted/50 px-2 shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
