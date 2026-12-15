export const DOWNLOAD_RANGES = ['top5', 'top10', 'top25', 'latest5', 'latest10', 'latest25', 'all'] as const;

export type DownloadRange = (typeof DOWNLOAD_RANGES)[number];

export interface DownloadRangeSpec {
  mode: 'top' | 'latest' | 'all';
  count: number;
}

const RANGE_SPECS: Record<DownloadRange, DownloadRangeSpec> = {
  top5: { mode: 'top', count: 5 },
  top10: { mode: 'top', count: 10 },
  top25: { mode: 'top', count: 25 },
  latest5: { mode: 'latest', count: 5 },
  latest10: { mode: 'latest', count: 10 },
  latest25: { mode: 'latest', count: 25 },
  all: { mode: 'all', count: 0 },
};

export function getDownloadRangeSpec(range: DownloadRange): DownloadRangeSpec {
  return RANGE_SPECS[range];
}

/** A range that would show every item is redundant with `all`, so it is hidden. */
export function isDownloadRangeAvailable(range: DownloadRange, total: number): boolean {
  const spec = getDownloadRangeSpec(range);
  return spec.mode === 'all' || spec.count < total;
}

/**
 * Apply a range to a chronological list. `top` sorts by downloads first,
 * `latest` keeps the tail, `all` keeps the order unchanged.
 */
export function applyDownloadRange<T>(items: T[], range: DownloadRange, getDownloads: (item: T) => number): T[] {
  const spec = getDownloadRangeSpec(range);
  if (spec.mode === 'all') {
    return items;
  }
  if (spec.mode === 'latest') {
    return items.slice(-spec.count);
  }
  return [...items].sort((a, b) => getDownloads(b) - getDownloads(a)).slice(0, spec.count);
}
