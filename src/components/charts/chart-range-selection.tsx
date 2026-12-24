'use client';

import { X } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/utils';

import type { ChartClickState } from './pinned-chart-tooltip';

export interface ChartRangeSlice<T> {
  points: T[];
  startIndex: number;
  endIndex: number;
}

export interface ChartHighlightBounds {
  x1: string;
  x2: string;
}

function orderBounds<T extends { label: string }>(
  points: readonly T[],
  labelA: string | null,
  labelB: string | null
): { startIndex: number; endIndex: number; x1: string; x2: string } | null {
  if (!labelA || !labelB) {
    return null;
  }
  const indexA = points.findIndex((item) => item.label === labelA);
  const indexB = points.findIndex((item) => item.label === labelB);
  if (indexA === -1 || indexB === -1) {
    return null;
  }
  const startIndex = Math.min(indexA, indexB);
  const endIndex = Math.max(indexA, indexB);
  const startPoint = points[startIndex];
  const endPoint = points[endIndex];
  if (!startPoint || !endPoint) {
    return null;
  }
  return { startIndex, endIndex, x1: startPoint.label, x2: endPoint.label };
}

/**
 * Manage drag-to-select range highlighting over Recharts line/area charts without breaking click-to-pin.
 *
 * @param points - Chart data points with a unique `label` per x-axis tick.
 * @param onCommit - Optional callback invoked when a drag selection is committed (e.g. to clear a pinned tooltip).
 */
export function useChartRangeSelection<T extends { label: string }>(points: readonly T[], onCommit?: () => void) {
  const [dragStartLabel, setDragStartLabel] = useState<string | null>(null);
  const [dragEndLabel, setDragEndLabel] = useState<string | null>(null);
  const [committed, setCommitted] = useState<{ startLabel: string; endLabel: string } | null>(null);

  const didDragRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const dragStartRef = useRef<string | null>(null);
  const dragEndRef = useRef<string | null>(null);
  const onCommitRef = useRef(onCommit);

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  const isDragging = dragStartLabel !== null;

  const clearSelection = useCallback(() => {
    setCommitted(null);
    setDragStartLabel(null);
    setDragEndLabel(null);
    dragStartRef.current = null;
    dragEndRef.current = null;
    didDragRef.current = false;
  }, []);

  const handleMouseDown = useCallback(
    (state: ChartClickState | null) => {
      const rawLabel = state?.activeLabel;
      if (rawLabel === undefined || rawLabel === null) {
        return;
      }
      const label = String(rawLabel);
      if (!points.some((item) => item.label === label)) {
        return;
      }
      didDragRef.current = false;
      suppressNextClickRef.current = false;
      dragStartRef.current = label;
      dragEndRef.current = label;
      setDragStartLabel(label);
      setDragEndLabel(label);
    },
    [points]
  );

  const handleMouseMove = useCallback(
    (state: ChartClickState | null) => {
      if (!dragStartRef.current) {
        return;
      }
      const rawLabel = state?.activeLabel;
      if (rawLabel === undefined || rawLabel === null) {
        return;
      }
      const label = String(rawLabel);
      if (!points.some((item) => item.label === label)) {
        return;
      }
      if (label !== dragStartRef.current) {
        didDragRef.current = true;
      }
      dragEndRef.current = label;
      setDragEndLabel(label);
    },
    [points]
  );

  useEffect(() => {
    if (!isDragging) {
      return;
    }

    function handleWindowMouseUp() {
      const startLabel = dragStartRef.current;
      const endLabel = dragEndRef.current;
      const dragged = didDragRef.current && startLabel !== null && endLabel !== null && startLabel !== endLabel;

      if (dragged) {
        const ordered = orderBounds(points, startLabel, endLabel);
        if (ordered) {
          suppressNextClickRef.current = true;
          setCommitted({ startLabel: ordered.x1, endLabel: ordered.x2 });
          onCommitRef.current?.();
        }
      }

      dragStartRef.current = null;
      dragEndRef.current = null;
      didDragRef.current = false;
      setDragStartLabel(null);
      setDragEndLabel(null);
    }

    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => window.removeEventListener('mouseup', handleWindowMouseUp);
  }, [isDragging, points]);

  useEffect(() => {
    if (!committed) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setCommitted(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [committed]);

  const consumeSuppressedClick = useCallback(() => {
    if (!suppressNextClickRef.current) {
      return false;
    }
    suppressNextClickRef.current = false;
    return true;
  }, []);

  const selectedSlice = useMemo<ChartRangeSlice<T> | null>(() => {
    if (!committed) {
      return null;
    }
    const ordered = orderBounds(points, committed.startLabel, committed.endLabel);
    if (!ordered) {
      return null;
    }
    return {
      points: points.slice(ordered.startIndex, ordered.endIndex + 1),
      startIndex: ordered.startIndex,
      endIndex: ordered.endIndex,
    };
  }, [committed, points]);

  const highlightBounds = useMemo<ChartHighlightBounds | null>(() => {
    if (dragStartLabel && dragEndLabel && dragStartLabel !== dragEndLabel) {
      const ordered = orderBounds(points, dragStartLabel, dragEndLabel);
      return ordered ? { x1: ordered.x1, x2: ordered.x2 } : null;
    }
    if (committed) {
      const ordered = orderBounds(points, committed.startLabel, committed.endLabel);
      return ordered ? { x1: ordered.x1, x2: ordered.x2 } : null;
    }
    return null;
  }, [committed, dragEndLabel, dragStartLabel, points]);

  return {
    isDragging,
    highlightBounds,
    selectedSlice,
    handleMouseDown,
    handleMouseMove,
    consumeSuppressedClick,
    clearSelection,
  };
}

interface ChartRangeSelectionBarProps {
  rangeLabel: string;
  bucketLabel: string;
  onClear: () => void;
  children: ReactNode;
}

/** Compact summary banner rendered when a user drags across a chart to select a range. */
export function ChartRangeSelectionBar({ rangeLabel, bucketLabel, onClear, children }: ChartRangeSelectionBarProps) {
  const { t } = useT();

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-medium text-foreground">
          {rangeLabel} <span className="font-normal text-muted-foreground">({bucketLabel})</span>
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">{children}</div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={onClear}
        className="h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <X className="size-3" />
        <span>{t('insights.trends.selection.clear')}</span>
      </Button>
    </div>
  );
}
