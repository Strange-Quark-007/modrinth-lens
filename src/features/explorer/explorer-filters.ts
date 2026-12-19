import type { OpenSourceFilter, ProjectEnvironmentFilter, ProjectTypeFilter, SearchSortIndex } from '@/types/types';

import { type NumericFilter, parseNumericFilter } from './custom-filters';
import { DISCOVERY_PRESET_IDS } from './discovery-presets';
import type { DiscoveryPresetId } from './discovery-presets.config';

/** Complete explorer filter state mirrored to URL query parameters. */
export interface ExplorerFiltersState {
  query: string;
  projectType: ProjectTypeFilter;
  environment: ProjectEnvironmentFilter;
  openSource: OpenSourceFilter;
  loaders: string[];
  categories: string[];
  excludeCategories: string[];
  gameVersions: string[];
  index: SearchSortIndex;
  order: 'desc' | 'asc';
  limit: number;
  preset: DiscoveryPresetId | null;
  omittedFacets: string[];
  downloads: NumericFilter | null;
  follows: NumericFilter | null;
  /** Created age range in days. `min` is the oldest bound, `max` the newest. */
  createdAge: NumericFilter | null;
  /** Updated age range in days. `min` is the oldest bound, `max` the newest. */
  updatedAge: NumericFilter | null;
}

/** Default explorer filters used when a URL parameter is absent or invalid. */
export const DEFAULT_EXPLORER_FILTERS: ExplorerFiltersState = {
  query: '',
  projectType: 'mod',
  environment: 'all',
  openSource: 'all',
  loaders: [],
  categories: [],
  excludeCategories: [],
  gameVersions: [],
  index: 'newest',
  order: 'desc',
  limit: 20,
  preset: null,
  omittedFacets: [],
  downloads: null,
  follows: null,
  createdAge: null,
  updatedAge: null,
};

const VALID_TYPES = new Set<ProjectTypeFilter>([
  'all',
  'mod',
  'modpack',
  'resourcepack',
  'shader',
  'plugin',
  'datapack',
]);
const VALID_ENVIRONMENTS = new Set<ProjectEnvironmentFilter>(['all', 'client', 'server', 'client-only', 'server-only']);
const VALID_OPEN_SOURCE = new Set<OpenSourceFilter>(['all', 'open', 'closed']);
const VALID_SORTS = new Set<SearchSortIndex>(['downloads', 'follows', 'newest', 'updated', 'relevance']);
const VALID_LIMITS = new Set([10, 20, 50, 100]);

/**
 * Parse explorer filters and page number from URL query parameters.
 *
 * Invalid values fall back to {@link DEFAULT_EXPLORER_FILTERS}.
 *
 * @param searchParams - URL search parameters with a `get(name)` accessor.
 * @returns Parsed filter state and a 1-based page number.
 */
export function parseExplorerFilters(searchParams: Pick<URLSearchParams, 'get'>): {
  filters: ExplorerFiltersState;
  page: number;
} {
  const urlQuery = searchParams.get('query') ?? DEFAULT_EXPLORER_FILTERS.query;
  const rawType = searchParams.get('type') as ProjectTypeFilter | null;
  const rawEnvironment = searchParams.get('env') as ProjectEnvironmentFilter | null;
  const rawOpenSource = searchParams.get('oss') as OpenSourceFilter | null;
  const rawLoaders = searchParams.get('loaders') ?? searchParams.get('loader');
  const rawCategories = searchParams.get('categories') ?? searchParams.get('category');
  const rawExcludeCategories = searchParams.get('excludeCategories');
  const rawVersions = searchParams.get('versions') ?? searchParams.get('version');
  const rawPreset = searchParams.get('preset') as DiscoveryPresetId | null;
  const rawOmit = searchParams.get('omit');
  const rawDlMin = searchParams.get('dlMin');
  const rawDlMax = searchParams.get('dlMax');
  const rawFlMin = searchParams.get('flMin');
  const rawFlMax = searchParams.get('flMax');
  const rawCreatedMin = searchParams.get('createdMin');
  const rawCreatedMax = searchParams.get('createdMax');
  const rawUpdatedMin = searchParams.get('updatedMin');
  const rawUpdatedMax = searchParams.get('updatedMax');
  const legacyUpdated = searchParams.get('updated');
  const rawSort = searchParams.get('sort') as SearchSortIndex | null;
  const rawOrder = searchParams.get('order');
  const rawLimit = Number(searchParams.get('limit'));
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  return {
    page,
    filters: {
      query: urlQuery,
      projectType: rawType && VALID_TYPES.has(rawType) ? rawType : DEFAULT_EXPLORER_FILTERS.projectType,
      environment:
        rawEnvironment && VALID_ENVIRONMENTS.has(rawEnvironment)
          ? rawEnvironment
          : DEFAULT_EXPLORER_FILTERS.environment,
      openSource:
        rawOpenSource && VALID_OPEN_SOURCE.has(rawOpenSource) ? rawOpenSource : DEFAULT_EXPLORER_FILTERS.openSource,
      loaders: rawLoaders ? rawLoaders.split(',').filter(Boolean) : [],
      categories: rawCategories ? rawCategories.split(',').filter(Boolean) : [],
      excludeCategories: rawExcludeCategories ? rawExcludeCategories.split(',').filter(Boolean) : [],
      gameVersions: rawVersions ? rawVersions.split(',').filter(Boolean) : [],
      index: rawSort && VALID_SORTS.has(rawSort) ? rawSort : DEFAULT_EXPLORER_FILTERS.index,
      order: rawOrder === 'asc' ? 'asc' : 'desc',
      limit: VALID_LIMITS.has(rawLimit) ? rawLimit : DEFAULT_EXPLORER_FILTERS.limit,
      preset: rawPreset && DISCOVERY_PRESET_IDS.has(rawPreset) ? rawPreset : DEFAULT_EXPLORER_FILTERS.preset,
      omittedFacets: rawOmit ? rawOmit.split(',').filter(Boolean) : [],
      downloads: parseNumericFilter(rawDlMin, rawDlMax),
      follows: parseNumericFilter(rawFlMin, rawFlMax),
      createdAge: parseNumericFilter(rawCreatedMin, rawCreatedMax),
      updatedAge:
        parseNumericFilter(rawUpdatedMin, rawUpdatedMax) ?? (legacyUpdated ? { min: '', max: legacyUpdated } : null),
    },
  };
}

/**
 * Serialize explorer filters and page number into an `/explorer` URL.
 *
 * Default values are omitted to keep URLs short.
 *
 * @param filters - Explorer filter state to serialize.
 * @param page - 1-based page number; page 1 is omitted.
 * @returns Relative explorer URL with query string when needed.
 */
export function buildExplorerUrl(filters: ExplorerFiltersState, page: number): string {
  const params = new URLSearchParams();
  if (filters.query) {
    params.set('query', filters.query);
  }
  if (filters.projectType !== DEFAULT_EXPLORER_FILTERS.projectType) {
    params.set('type', filters.projectType);
  }
  if (filters.environment !== DEFAULT_EXPLORER_FILTERS.environment) {
    params.set('env', filters.environment);
  }
  if (filters.openSource !== DEFAULT_EXPLORER_FILTERS.openSource) {
    params.set('oss', filters.openSource);
  }
  if (filters.loaders.length > 0) {
    params.set('loaders', filters.loaders.join(','));
  }
  if (filters.categories.length > 0) {
    params.set('categories', filters.categories.join(','));
  }
  if (filters.excludeCategories.length > 0) {
    params.set('excludeCategories', filters.excludeCategories.join(','));
  }
  if (filters.gameVersions.length > 0) {
    params.set('versions', filters.gameVersions.join(','));
  }
  if (filters.preset) {
    params.set('preset', filters.preset);
  }
  if (filters.omittedFacets.length > 0) {
    params.set('omit', filters.omittedFacets.join(','));
  }
  if (filters.downloads?.min.trim()) {
    params.set('dlMin', filters.downloads.min);
  }
  if (filters.downloads?.max.trim()) {
    params.set('dlMax', filters.downloads.max);
  }
  if (filters.follows?.min.trim()) {
    params.set('flMin', filters.follows.min);
  }
  if (filters.follows?.max.trim()) {
    params.set('flMax', filters.follows.max);
  }
  if (filters.createdAge?.min.trim()) {
    params.set('createdMin', filters.createdAge.min);
  }
  if (filters.createdAge?.max.trim()) {
    params.set('createdMax', filters.createdAge.max);
  }
  if (filters.updatedAge?.min.trim()) {
    params.set('updatedMin', filters.updatedAge.min);
  }
  if (filters.updatedAge?.max.trim()) {
    params.set('updatedMax', filters.updatedAge.max);
  }
  if (filters.index !== DEFAULT_EXPLORER_FILTERS.index) {
    params.set('sort', filters.index);
  }
  if (filters.order !== DEFAULT_EXPLORER_FILTERS.order) {
    params.set('order', filters.order);
  }
  if (filters.limit !== DEFAULT_EXPLORER_FILTERS.limit) {
    params.set('limit', String(filters.limit));
  }
  if (page > 1) {
    params.set('page', String(page));
  }

  const qs = params.toString();
  return qs ? `/explorer?${qs}` : '/explorer';
}
