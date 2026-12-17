const EMPTY_VALUE = '—';

function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Format large counts compactly (e.g. 12500 -> "12.5K").
 *
 * @param value - Number to format. Nullish or NaN values render as an em dash.
 * @returns Compact en-US formatted count.
 */
export function formatCompactNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EMPTY_VALUE;
  }
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Format a number with grouped thousands and no abbreviation (e.g. 169207 -> "169,207").
 *
 * @param value - Number to format. Nullish or NaN values render as an em dash.
 * @returns Full en-US formatted number.
 */
export function formatFullNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EMPTY_VALUE;
  }
  return new Intl.NumberFormat('en-US').format(value);
}

/**
 * Format an ISO timestamp as a short readable UTC date and time (e.g. "May 11, 2026, 04:55 PM UTC").
 *
 * @param iso - ISO timestamp string.
 * @returns Formatted UTC date-time, or an em dash when missing or invalid.
 */
export function formatDateTime(iso?: string | null): string {
  const date = parseIsoDate(iso);
  if (!date) {
    return EMPTY_VALUE;
  }
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

/**
 * Format a percentage number without the symbol, keeping one decimal for small values.
 *
 * @param value - Percentage value in the 0–100 range.
 * @returns Formatted percentage without `%`, or an em dash when missing.
 */
export function formatPercentValue(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EMPTY_VALUE;
  }
  if (value === 0) {
    return '0';
  }
  if (value < 1) {
    const fixed = value.toFixed(1);
    return fixed === '0.0' ? '<0.1' : fixed;
  }
  return value.toFixed(0);
}

/**
 * Format a percentage with the symbol (e.g. 0.22 -> "0.2%", 36.6 -> "37%").
 *
 * @param value - Percentage value in the 0–100 range.
 * @returns Formatted percentage with `%`, or an em dash when missing.
 */
export function formatPercent(value: number | null | undefined): string {
  const formatted = formatPercentValue(value);
  return formatted === EMPTY_VALUE ? formatted : `${formatted}%`;
}

/**
 * Format a Unix millisecond timestamp as a short date + local time (e.g. "Dec 13, 06:14 PM GMT+5:30").
 *
 * @param ms - Unix timestamp in milliseconds.
 * @returns Formatted local date-time, or an em dash when missing.
 */
export function formatTimestamp(ms: number | null | undefined): string {
  if (!ms || Number.isNaN(ms)) {
    return EMPTY_VALUE;
  }
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

/**
 * Format an ISO timestamp into a short readable date.
 *
 * @param iso - ISO timestamp string.
 * @returns Formatted date, or an em dash when missing or invalid.
 */
export function formatDate(iso?: string | null): string {
  const date = parseIsoDate(iso);
  if (!date) {
    return EMPTY_VALUE;
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format an ISO timestamp into month and year (e.g. "Jul 2025").
 *
 * @param iso - ISO timestamp string.
 * @returns Formatted month and year, or an em dash when missing or invalid.
 */
export function formatMonthYear(iso?: string | null): string {
  const date = parseIsoDate(iso);
  if (!date) {
    return EMPTY_VALUE;
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
  });
}

/**
 * Format an elapsed duration in milliseconds into a concise label.
 *
 * @param diffMs - Signed duration in milliseconds.
 * @param compact - When true, large durations use whole days only.
 * @returns Human-readable duration, or an em dash when missing.
 */
export function formatDurationMs(diffMs: number | null | undefined, compact = false): string {
  if (diffMs === null || diffMs === undefined || Number.isNaN(diffMs)) {
    return EMPTY_VALUE;
  }

  const sign = diffMs < 0 ? '-' : '';
  const absHours = Math.abs(diffMs) / (1000 * 60 * 60);

  if (absHours < 1) {
    const mins = Math.round(absHours * 60);
    return `${sign}${mins} min`;
  }
  if (absHours < 24) {
    return `${sign}${absHours.toFixed(1)}h`;
  }

  const absDays = absHours / 24;
  if (compact) {
    return `${sign}${Math.round(absDays)}d`;
  }
  const formattedDays = absDays.toFixed(1);
  if (absDays >= 30) {
    const months = (absDays / 30.4375).toFixed(1);
    return `${sign}${formattedDays}d (${months} mo)`;
  }

  return `${sign}${formattedDays}d`;
}

/**
 * Format an ISO timestamp relative to `nowMs` (e.g. "45h ago", "3d ago").
 *
 * @param iso - ISO timestamp string.
 * @param nowMs - Current time in milliseconds. Without it, a short date is used.
 * @returns Relative time label, short date, or an em dash.
 */
export function formatRelativeTime(iso?: string | null, nowMs?: number): string {
  const date = parseIsoDate(iso);
  if (!iso) {
    return EMPTY_VALUE;
  }
  if (!nowMs) {
    return formatDate(iso);
  }
  if (!date) {
    return EMPTY_VALUE;
  }

  const diffSeconds = Math.round((date.getTime() - nowMs) / 1000);

  const rtf = new Intl.RelativeTimeFormat('en-US', { numeric: 'always', style: 'short' });
  const absSeconds = Math.abs(diffSeconds);

  const formatUnit = (value: number, unit: Intl.RelativeTimeFormatUnit) => rtf.format(value, unit).replace(/\./g, '');

  if (absSeconds < 60) {
    return formatUnit(diffSeconds, 'second');
  }
  if (absSeconds < 3600) {
    return formatUnit(Math.round(diffSeconds / 60), 'minute');
  }
  if (absSeconds < 172800) {
    return formatUnit(Math.round(diffSeconds / 3600), 'hour');
  }
  if (absSeconds < 2592000) {
    return formatUnit(Math.round(diffSeconds / 86400), 'day');
  }
  if (absSeconds < 31536000) {
    return formatUnit(Math.round(diffSeconds / 2592000), 'month');
  }
  return formatUnit(Math.round(diffSeconds / 31536000), 'year');
}

/**
 * Compute human-readable elapsed time between two ISO timestamps.
 *
 * @param startIso - Earlier ISO timestamp.
 * @param endIso - Later ISO timestamp.
 * @returns Human-readable duration, or an em dash when either timestamp is missing or invalid.
 */
export function formatDuration(startIso?: string | null, endIso?: string | null): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) {
    return EMPTY_VALUE;
  }

  return formatDurationMs(end.getTime() - start.getTime());
}
