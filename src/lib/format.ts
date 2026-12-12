/**
 * Format large counts compactly (e.g. 12500 -> "12.5K").
 */
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Format an ISO timestamp into a short readable date.
 */
export function formatDate(iso?: string | null): string {
  if (!iso) {
    return '—';
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Compute human-readable elapsed time between two ISO timestamps.
 */
export function formatDuration(startIso?: string | null, endIso?: string | null): string {
  if (!startIso || !endIso) {
    return '—';
  }

  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();

  if (Number.isNaN(diffMs)) {
    return '—';
  }

  const sign = diffMs < 0 ? '-' : '';
  const absHours = Math.abs(diffMs) / (1000 * 60 * 60);

  if (absHours < 1) {
    const mins = Math.round(absHours * 60);
    return `${sign}${mins}m`;
  }
  if (absHours < 24) {
    return `${sign}${absHours.toFixed(1)}h`;
  }
  return `${sign}${(absHours / 24).toFixed(1)}d`;
}
