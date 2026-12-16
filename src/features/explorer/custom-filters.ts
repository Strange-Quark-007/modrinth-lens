export interface NumericFilter {
  min: string;
  max: string;
}

export type NumericFilterField = 'downloads' | 'follows';

export function parseNumericFilter(min: string | null, max: string | null): NumericFilter | null {
  if (!min && !max) {
    return null;
  }
  return { min: min ?? '', max: max ?? '' };
}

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
