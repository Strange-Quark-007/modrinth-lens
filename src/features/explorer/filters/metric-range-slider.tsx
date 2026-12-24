'use client';

import { cn } from 'cn';
import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useT } from '@/i18n/utils';

import type { NumericFilter } from '../custom-filters';
import {
  formatMetricRangeSummary,
  type SliderStop,
  snapNearestThumb,
  STOP_STEP,
  stopPositionToValue,
  valueToStopPosition,
} from '../range-slider-stops';

export const DOWNLOADS_STOPS: readonly SliderStop[] = [
  { value: 0, label: 'Any' },
  { value: 1_000, label: '1K' },
  { value: 10_000, label: '10K' },
  { value: 100_000, label: '100K' },
  { value: 500_000, label: '500K' },
  { value: 1_000_000, label: '1M' },
  { value: 5_000_000, label: '5M' },
  { value: 10_000_000, label: '10M' },
  { value: 50_000_000, label: '50M' },
  { value: 100_000_000, label: '100M+' },
];

export const FOLLOWERS_STOPS: readonly SliderStop[] = [
  { value: 0, label: 'Any' },
  { value: 10, label: '10' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 500, label: '500' },
  { value: 1_000, label: '1K' },
  { value: 5_000, label: '5K' },
  { value: 10_000, label: '10K' },
  { value: 50_000, label: '50K' },
  { value: 100_000, label: '100K+' },
];

interface MetricRangeSliderProps {
  label: string;
  filter: NumericFilter | null;
  stops: readonly SliderStop[];
  minPlaceholder: string;
  maxPlaceholder: string;
  onChange: (next: NumericFilter | null) => void;
}

/**
 * Dual-thumb log-like range slider paired with synchronized Min/Max numeric inputs.
 *
 * @param props - Field label, filter state, scale stops, placeholders, and change handler.
 */
export function MetricRangeSlider({
  label,
  filter,
  stops,
  minPlaceholder,
  maxPlaceholder,
  onChange,
}: MetricRangeSliderProps) {
  const { t } = useT();
  const maxStop = stops[stops.length - 1].value;
  const sliderMax = (stops.length - 1) * STOP_STEP;

  const [draft, setDraft] = useState<[number, number] | null>(null);

  const parsedMin = filter?.min.trim() ? Number(filter.min) : null;
  const parsedMax = filter?.max.trim() ? Number(filter.max) : null;
  const safeMin = parsedMin !== null && Number.isFinite(parsedMin) && parsedMin >= 0 ? parsedMin : null;
  const safeMax = parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : null;

  const committedPos0 = safeMin !== null ? valueToStopPosition(safeMin, stops) : 0;
  const committedPos1 = safeMax !== null ? valueToStopPosition(safeMax, stops) : sliderMax;
  const positions: [number, number] = draft ?? [
    Math.min(committedPos0, committedPos1),
    Math.max(committedPos0, committedPos1),
  ];

  const displayMin = draft ? (positions[0] <= 0 ? null : stopPositionToValue(positions[0], stops)) : safeMin;
  const displayMax = draft ? (positions[1] >= sliderMax ? null : stopPositionToValue(positions[1], stops)) : safeMax;

  const summary = formatMetricRangeSummary(displayMin, displayMax, t('explorer.environment.all'));

  function commitSlider(next: number[]) {
    setDraft(null);
    const nextMin = next[0] <= 0 ? '' : String(stopPositionToValue(next[0], stops));
    const nextMax = next[1] >= sliderMax ? '' : String(stopPositionToValue(next[1], stops));
    onChange(nextMin || nextMax ? { min: nextMin, max: nextMax } : null);
  }

  function handleInputChange(bound: 'min' | 'max', raw: string) {
    setDraft(null);
    const nextMin = bound === 'min' ? raw : (filter?.min ?? '');
    const nextMax = bound === 'max' ? raw : (filter?.max ?? '');
    onChange(nextMin.trim() || nextMax.trim() ? { min: nextMin, max: nextMax } : null);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground">{summary}</span>
      </div>

      <Slider
        value={positions}
        min={0}
        max={sliderMax}
        step={STOP_STEP}
        onValueChange={(next) => setDraft([next[0], next[1]])}
        onValueCommitted={commitSlider}
        getAriaLabel={(index) =>
          index === 0 ? `${label} ${t('explorer.advanced.min')}` : `${label} ${t('explorer.advanced.max')}`
        }
      />

      <div className="flex items-center justify-between gap-0.5">
        {stops.map((stop, idx) => {
          const stopPos = idx * STOP_STEP;
          const isSelected = stopPos === positions[0] || stopPos === positions[1];
          const inRange = stopPos >= positions[0] && stopPos <= positions[1];
          return (
            <button
              key={stop.label}
              type="button"
              onClick={() => commitSlider(snapNearestThumb(positions, stopPos))}
              className={cn(
                'cursor-pointer rounded px-0.5 py-0.5 text-[10px] leading-none transition-colors hover:text-foreground',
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

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <div className="space-y-1">
          <span className="block text-[11px] text-muted-foreground">{t('explorer.advanced.min')}</span>
          <Input
            type="number"
            min={0}
            max={maxStop * 10}
            inputMode="numeric"
            placeholder={minPlaceholder}
            value={filter?.min ?? ''}
            onChange={(e) => handleInputChange('min', e.target.value)}
            aria-label={`${label} ${t('explorer.advanced.min')}`}
            className="h-8 text-xs md:text-xs"
          />
        </div>
        <div className="space-y-1">
          <span className="block text-[11px] text-muted-foreground">{t('explorer.advanced.max')}</span>
          <Input
            type="number"
            min={0}
            max={maxStop * 10}
            inputMode="numeric"
            placeholder={maxPlaceholder}
            value={filter?.max ?? ''}
            onChange={(e) => handleInputChange('max', e.target.value)}
            aria-label={`${label} ${t('explorer.advanced.max')}`}
            className="h-8 text-xs md:text-xs"
          />
        </div>
      </div>
    </div>
  );
}
