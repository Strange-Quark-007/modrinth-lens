'use client';

import { cn } from 'cn';
import { useState } from 'react';

import { Slider } from '@/components/ui/slider';
import { useT } from '@/i18n/utils';

import type { NumericFilter } from '../custom-filters';
import {
  type SliderStop,
  snapNearestThumb,
  STOP_STEP,
  stopPositionToValue,
  valueToStopPosition,
} from '../range-slider-stops';

const MAX_DAYS = 1_825;
const UNBOUNDED_DAYS = 1_826;

const TIME_STOPS: readonly SliderStop[] = [
  { value: 0, label: 'Now' },
  { value: 7, label: '1w' },
  { value: 30, label: '1m' },
  { value: 90, label: '3m' },
  { value: 180, label: '6m' },
  { value: 365, label: '1y' },
  { value: 730, label: '2y' },
  { value: MAX_DAYS, label: '5y' },
  { value: UNBOUNDED_DAYS, label: 'Any' },
];

const SLIDER_MAX = (TIME_STOPS.length - 1) * STOP_STEP;

function clampDays(days: number): number {
  return Math.min(UNBOUNDED_DAYS, Math.max(0, days));
}

function resolveDays(
  filter: NumericFilter | null,
  fallback: { min?: number; max?: number } | undefined
): [number, number] {
  const min = filter?.min.trim() ? Number(filter.min) : (fallback?.min ?? 0);
  const max = filter?.max.trim() ? Number(filter.max) : (fallback?.max ?? UNBOUNDED_DAYS);
  const safeMin = Number.isFinite(min) ? clampDays(min) : 0;
  const safeMax = Number.isFinite(max) ? clampDays(max) : UNBOUNDED_DAYS;
  return [Math.min(safeMin, safeMax), Math.max(safeMin, safeMax)];
}

interface TimeRangeSliderProps {
  label: string;
  filter: NumericFilter | null;
  fallback?: { min?: number; max?: number };
  onChange: (next: NumericFilter | null) => void;
}

/**
 * Dual-thumb age-range slider for created or updated timestamps with discrete time ticks.
 *
 * @param props - Field label, explicit filter, preset fallback, and change handler.
 */
export function TimeRangeSlider({ label, filter, fallback, onChange }: TimeRangeSliderProps) {
  const { t } = useT();
  const [draft, setDraft] = useState<[number, number] | null>(null);
  const [minDays, maxDays] = resolveDays(filter, fallback);
  const positions: [number, number] = draft ?? [
    valueToStopPosition(minDays, TIME_STOPS),
    valueToStopPosition(maxDays, TIME_STOPS),
  ];

  function formatDays(days: number): string {
    if (days >= 365 && days % 365 === 0) {
      return t('explorer.time.years', { years: days / 365 });
    }
    if (days >= 30 && days % 30 === 0) {
      return t('explorer.time.months', { months: days / 30 });
    }
    if (days >= 7 && days % 7 === 0) {
      return t('explorer.time.weeks', { weeks: days / 7 });
    }
    return t('explorer.time.days', { days });
  }

  const lower = positions[0] <= 0 ? null : stopPositionToValue(positions[0], TIME_STOPS);
  const upper = positions[1] >= SLIDER_MAX ? null : stopPositionToValue(positions[1], TIME_STOPS);

  let rangeLabel = t('explorer.time.any');
  if (lower === null && upper !== null) {
    rangeLabel = t('explorer.time.within', { value: formatDays(upper) });
  } else if (lower !== null && upper === null) {
    rangeLabel = t('explorer.time.olderThan', { value: formatDays(lower) });
  } else if (lower !== null && upper !== null) {
    rangeLabel = t('explorer.time.between', { min: formatDays(lower), max: formatDays(upper) });
  }

  function commit(next: number[]) {
    setDraft(null);
    const min = next[0] <= 0 ? '' : String(stopPositionToValue(next[0], TIME_STOPS));
    const max = next[1] >= SLIDER_MAX ? '' : String(stopPositionToValue(next[1], TIME_STOPS));
    onChange(min || max ? { min, max } : null);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground">{rangeLabel}</span>
      </div>
      <Slider
        value={positions}
        min={0}
        max={SLIDER_MAX}
        step={STOP_STEP}
        onValueChange={(next) => setDraft([next[0], next[1]])}
        onValueCommitted={commit}
        getAriaLabel={(index) =>
          index === 0 ? `${label} ${t('explorer.advanced.min')}` : `${label} ${t('explorer.advanced.max')}`
        }
      />
      <div className="flex items-center justify-between gap-1">
        {TIME_STOPS.map((stop, idx) => {
          const stopPos = idx * STOP_STEP;
          const isSelected = stopPos === positions[0] || stopPos === positions[1];
          const inRange = stopPos >= positions[0] && stopPos <= positions[1];
          return (
            <button
              key={stop.label}
              type="button"
              onClick={() => commit(snapNearestThumb(positions, stopPos))}
              className={cn(
                'cursor-pointer rounded px-1 py-0.5 text-[10px] leading-none transition-colors hover:text-foreground',
                isSelected
                  ? 'font-semibold text-foreground'
                  : inRange
                    ? 'text-muted-foreground'
                    : 'text-muted-foreground/50'
              )}
            >
              {stop.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
