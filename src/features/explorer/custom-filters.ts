import type { PresetNumericRange } from './discovery-presets.config';

/** Raw minimum/maximum numeric filter input values. */
export interface NumericFilter {
  min: string;
  max: string;
}

/** Numeric fields that support explorer range filters. */
export type NumericFilterField = 'downloads' | 'follows';

/**
 * Parse a numeric filter from URL parameters.
 *
 * @param min - Minimum value string from the URL, if present.
 * @param max - Maximum value string from the URL, if present.
 * @returns Filter object, or null when neither bound is present.
 */
export function parseNumericFilter(min: string | null, max: string | null): NumericFilter | null {
  if (!min && !max) {
    return null;
  }
  return { min: min ?? '', max: max ?? '' };
}

/**
 * Convert a preset numeric range into the editable string filter shape.
 *
 * @param range - Preset minimum/maximum bounds.
 * @returns Numeric filter, or null when the range has no bounds.
 */
export function rangeToNumericFilter(range?: PresetNumericRange): NumericFilter | null {
  if (!range || (range.min === undefined && range.max === undefined)) {
    return null;
  }
  return {
    min: range.min !== undefined ? String(range.min) : '',
    max: range.max !== undefined ? String(range.max) : '',
  };
}

/**
 * Compare two numeric filters by their raw string bounds.
 *
 * @param a - First filter.
 * @param b - Second filter.
 * @returns True when both filters have identical bounds, treating absent filters as empty.
 */
export function numericFiltersEqual(a: NumericFilter | null, b: NumericFilter | null): boolean {
  return (a?.min ?? '') === (b?.min ?? '') && (a?.max ?? '') === (b?.max ?? '');
}

/**
 * Build Modrinth facets for a numeric field filter.
 *
 * @param field - Numeric field name (`downloads` or `follows`).
 * @param filter - User-entered numeric bounds.
 * @returns Facet groups for valid bounds only.
 */
export function getNumericFilterFacets(field: NumericFilterField, filter: NumericFilter | null): string[][] {
  if (!filter) {
    return [];
  }

  const facets: string[][] = [];
  const min = Number(filter.min);
  if (filter.min.trim() !== '' && Number.isFinite(min) && min >= 0) {
    facets.push([`${field} >= ${Math.floor(min)}`]);
  }

  const max = Number(filter.max);
  if (filter.max.trim() !== '' && Number.isFinite(max) && max >= 0) {
    facets.push([`${field} <= ${Math.floor(max)}`]);
  }

  return facets;
}
