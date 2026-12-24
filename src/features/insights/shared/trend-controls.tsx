'use client';

import { useState } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { TrendGranularity, TrendGranularityParam } from '@/db/types';
import { useT } from '@/i18n/utils';

export const TREND_RANGE_OPTIONS = [14, 30, 60, 90, 180, 365, 730, 'all'] as const;
export type TrendRange = (typeof TREND_RANGE_OPTIONS)[number];

const GRANULARITY_OPTIONS: readonly TrendGranularityParam[] = ['auto', 'day', 'week', 'month'] as const;

export function formatShortUtcDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatFullUtcDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function formatTrendBucketLabel(isoDate: string, granularity: TrendGranularity): string {
  if (granularity === 'month') {
    const date = new Date(`${isoDate}T00:00:00Z`);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  return formatShortUtcDate(isoDate);
}

export function getAiPolicyTargetDate(granularity: TrendGranularity): string {
  if (granularity === 'month') {
    return '2026-08-01';
  }
  if (granularity === 'week') {
    return '2026-08-10';
  }
  return '2026-08-13';
}

export function useTrendRangeState(initialDays: TrendRange = 30, onRangeChange?: () => void) {
  const [days, setDays] = useState<TrendRange>(initialDays);
  const [granularity, setGranularity] = useState<TrendGranularityParam>('auto');

  function updateDays(nextDays: TrendRange) {
    setDays(nextDays);
    if (
      (granularity === 'day' && (nextDays === 'all' || nextDays > 180)) ||
      (granularity === 'week' && (nextDays === 'all' || nextDays > 365))
    ) {
      setGranularity('auto');
    }
    onRangeChange?.();
  }

  function updateGranularity(nextGranularity: TrendGranularityParam) {
    setGranularity(nextGranularity);
    onRangeChange?.();
  }

  return { days, granularity, updateDays, updateGranularity };
}

interface TrendRangeControlsProps {
  days: TrendRange;
  granularity: TrendGranularityParam;
  onDaysChange: (days: TrendRange) => void;
  onGranularityChange: (granularity: TrendGranularityParam) => void;
}

/** Shared Interval + Range select controls for Neon-backed trend charts. */
export function TrendRangeControls({ days, granularity, onDaysChange, onGranularityChange }: TrendRangeControlsProps) {
  const { t } = useT();
  const isDailyAllowed = days !== 'all' && days <= 180;
  const isWeeklyAllowed = days !== 'all' && days <= 365;

  const rangeOptions = TREND_RANGE_OPTIONS.map((value) => ({
    value: String(value),
    label: value === 'all' ? t('insights.approvalTrends.range.all') : t(`insights.approvalTrends.range.${value}d`),
  }));

  const granularityOptions = GRANULARITY_OPTIONS.map((value) => ({
    value,
    label: t(`insights.approvalTrends.granularity.${value}`),
    disabled: (value === 'day' && !isDailyAllowed) || (value === 'week' && !isWeeklyAllowed),
  }));

  return (
    <>
      <Select
        modal={false}
        value={granularity}
        items={granularityOptions}
        onValueChange={(value) => {
          if (value) {
            onGranularityChange(value as TrendGranularityParam);
          }
        }}
      >
        <SelectTrigger aria-label={t('aria.trendGranularity')} label={t('label.interval')} className="w-full sm:w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {granularityOptions.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        modal={false}
        value={String(days)}
        items={rangeOptions}
        onValueChange={(value) => {
          if (value) {
            onDaysChange(value === 'all' ? 'all' : (Number(value) as TrendRange));
          }
        }}
      >
        <SelectTrigger aria-label={t('aria.timeRange')} label={t('label.range')} className="w-full sm:w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {rangeOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
