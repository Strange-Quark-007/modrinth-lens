'use client';

import { X } from 'lucide-react';
import { type ReactNode, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/utils';

export interface ChartClickState {
  activeLabel?: string | number;
  activeCoordinate?: { x: number; y: number };
}

export interface PinnedChartPoint<T> {
  point: T;
  label: string;
  left: number;
  top: number;
}

/**
 * Manage click-to-pin state and tooltip coordinates for Recharts line/area charts.
 *
 * @param points - Chart data points with a unique `label` per x-axis tick.
 */
export function usePinnedChartPoint<T extends { label: string }>(points: readonly T[]) {
  const [pinnedState, setPinnedState] = useState<{ label: string; left: number; top: number } | null>(null);
  const chartWrapperRef = useRef<HTMLDivElement>(null);

  const pinned = useMemo<PinnedChartPoint<T> | null>(() => {
    if (!pinnedState) {
      return null;
    }
    const point = points.find((item) => item.label === pinnedState.label);
    return point ? { ...pinnedState, point } : null;
  }, [points, pinnedState]);

  function handleChartClick(state: ChartClickState | null) {
    const rawLabel = state?.activeLabel;
    if (rawLabel === undefined || rawLabel === null) {
      return;
    }
    const label = String(rawLabel);
    if (!points.some((item) => item.label === label)) {
      return;
    }

    const wrapper = chartWrapperRef.current;
    const tooltipEl = wrapper?.querySelector('.recharts-tooltip-wrapper') as HTMLElement | null;
    let left = Math.max(8, (state?.activeCoordinate?.x ?? 60) + 12);
    let top = Math.max(8, Math.min((state?.activeCoordinate?.y ?? 40) - 24, 110));

    if (wrapper && tooltipEl) {
      const wrapperRect = wrapper.getBoundingClientRect();
      const tooltipRect = tooltipEl.getBoundingClientRect();
      if (tooltipRect.width > 0) {
        left = tooltipRect.left - wrapperRect.left;
        top = tooltipRect.top - wrapperRect.top;
      }
    }

    setPinnedState((prev) => (prev?.label === label ? null : { label, left, top }));
  }

  function clearPinned() {
    setPinnedState(null);
  }

  return { chartWrapperRef, pinned, handleChartClick, clearPinned };
}

interface PinnedChartTooltipProps {
  left: number;
  top: number;
  onUnpin: () => void;
  children: ReactNode;
}

/** Floating pinned tooltip container positioned at the clicked chart coordinates. */
export function PinnedChartTooltip({ left, top, onUnpin, children }: PinnedChartTooltipProps) {
  const { t } = useT();

  return (
    <div className="pointer-events-auto absolute z-10 shadow-md" style={{ left, top }}>
      <div className="relative">
        {children}
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onUnpin}
          aria-label={t('label.clearSelection')}
          className="absolute top-1.5 right-1.5 size-5 p-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3" />
        </Button>
      </div>
    </div>
  );
}
