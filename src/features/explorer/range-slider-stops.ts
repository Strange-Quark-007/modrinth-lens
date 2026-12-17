import { formatCompactNumber } from '@/lib/format';

export interface SliderStop {
  value: number;
  label: string;
}

export const STOP_STEP = 100;

/**
 * Map a numeric value onto a piecewise-linear slider position across `stops`.
 *
 * Each stop sits at `index * STOP_STEP`.
 */
export function valueToStopPosition(value: number, stops: readonly SliderStop[]): number {
  const maxPos = (stops.length - 1) * STOP_STEP;
  if (value <= stops[0].value) {
    return 0;
  }
  const lastIndex = stops.length - 1;
  if (value >= stops[lastIndex].value) {
    return maxPos;
  }

  for (let i = 0; i < lastIndex; i++) {
    const a = stops[i].value;
    const b = stops[i + 1].value;
    if (value >= a && value <= b) {
      const ratio = b === a ? 0 : (value - a) / (b - a);
      return Math.round((i + ratio) * STOP_STEP);
    }
  }
  return maxPos;
}

/**
 * Convert a slider position back to a numeric value using piecewise-linear interpolation.
 */
export function stopPositionToValue(position: number, stops: readonly SliderStop[]): number {
  const lastIndex = stops.length - 1;
  const maxPos = lastIndex * STOP_STEP;
  const clamped = Math.min(maxPos, Math.max(0, position));
  const segment = Math.min(lastIndex - 1, Math.floor(clamped / STOP_STEP));
  const fraction = (clamped - segment * STOP_STEP) / STOP_STEP;
  const a = stops[segment].value;
  const b = stops[segment + 1].value;
  return Math.round(a + fraction * (b - a));
}

/**
 * Snap the nearest thumb of a 2-thumb slider `[pos0, pos1]` to `targetPos`.
 */
export function snapNearestThumb(positions: [number, number], targetPos: number): [number, number] {
  const [p0, p1] = positions;
  const dist0 = Math.abs(targetPos - p0);
  const dist1 = Math.abs(targetPos - p1);
  if (dist0 < dist1 || (dist0 === dist1 && targetPos <= p0)) {
    return [Math.min(targetPos, p1), p1];
  }
  return [p0, Math.max(targetPos, p0)];
}

/**
 * Format a compact min/max numeric range summary (e.g. "1K+", "1K – 50K", "≤ 100K").
 */
export function formatMetricRangeSummary(minVal: number | null, maxVal: number | null, anyLabel: string): string {
  if (minVal === null && maxVal === null) {
    return anyLabel;
  }
  if (minVal !== null && maxVal === null) {
    return `${formatCompactNumber(minVal)}+`;
  }
  if (minVal === null && maxVal !== null) {
    return `≤ ${formatCompactNumber(maxVal)}`;
  }
  return `${formatCompactNumber(minVal!)} – ${formatCompactNumber(maxVal!)}`;
}
