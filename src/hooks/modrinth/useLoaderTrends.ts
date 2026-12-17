import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getLoaderNamesForType } from '@/lib/loader-tags';
import type { LoaderTag, ProjectResult, SearchResults } from '@/types/modrinth';
import type { BaseProjectType } from '@/types/types';

import {
  buildModrinthSearchUrl,
  CACHE_TTL,
  fetchModrinthFacetCount,
  modrinthFetcher,
  useHourlyTimestampBucket,
} from './client';
import { modrinthKeys } from './query-keys';
import { useModrinthCategoryCounts, useModrinthLoaderTags } from './useProjectCounts';
import { type CreationRange, useCreationPeriods, useModrinthCreationTrend } from './useProjectTrends';

const MAX_TREND_LOADERS = 4;
const COMBINATION_WINDOW_DAYS = 30;
const COMBINATION_PAGE_SIZE = 100;
const COMBINATION_MAX_PROJECTS = 2000;

// These tags describe the project's base environment, not a mod loader.
const NON_LOADER_TAGS = new Set(['datapack', 'minecraft']);

function getPrimaryLoaderNames(tags: LoaderTag[] | null | undefined, projectType: BaseProjectType) {
  return getLoaderNamesForType(tags ?? undefined, projectType).filter((name) => !NON_LOADER_TAGS.has(name));
}

/** One loader column in the loader cohort chart. */
export interface LoaderCohortLoader {
  loader: string;
  totalCount: number | null;
}

/** One period in the loader cohort chart. */
export interface LoaderCohortPoint {
  key: string;
  label: string;
  isCurrent: boolean;
  total: number | null;
  counts: Record<string, number | null>;
  shares: Record<string, number | null>;
}

/** One loader combination observed in recent projects. */
export interface LoaderCombinationItem {
  key: string;
  loaders: string[];
  count: number;
  sharePercent: number;
  projects: ProjectResult[];
}

/** Aggregate loader-combination summary for recent projects. */
export interface LoaderCombinationSummary {
  projectCount: number;
  totalCount: number;
  items: LoaderCombinationItem[];
}

/**
 * Share of newly created projects that support each loader, per creation period.
 *
 * Loader shares overlap: one project can count for several loaders.
 *
 * @param projectType - Project type to measure.
 * @param range - Relative or full-history range.
 */
export function useModrinthLoaderCohort(projectType: BaseProjectType, range: CreationRange) {
  const loaderTags = useModrinthLoaderTags();
  const loaderNames = useMemo(
    () => getPrimaryLoaderNames(loaderTags.data, projectType),
    [loaderTags.data, projectType]
  );
  const loaderCounts = useModrinthCategoryCounts(projectType, loaderNames);

  const loaders = useMemo<LoaderCohortLoader[]>(
    () =>
      loaderCounts.items
        .filter((item) => (item.count ?? 0) > 0)
        .slice(0, MAX_TREND_LOADERS)
        .map((item) => ({ loader: item.loader, totalCount: item.count })),
    [loaderCounts.items]
  );

  const periods = useCreationPeriods(range);
  const trend = useModrinthCreationTrend(projectType, range);
  const totalsByKey = useMemo(() => new Map(trend.points.map((point) => [point.key, point.count])), [trend.points]);

  const enabled = periods.length > 0 && loaders.length > 0;
  const typeFacet = [`project_type:${projectType}`];

  const queries = useQueries({
    queries: periods.flatMap((period) =>
      loaders.map((loader) => ({
        queryKey: modrinthKeys.count.loaderCreation(projectType, period.key, loader.loader),
        queryFn: () =>
          fetchModrinthFacetCount([
            typeFacet,
            [`created_timestamp >= ${period.startSec}`],
            [`created_timestamp < ${period.endSec}`],
            [`categories:${loader.loader}`],
          ]),
        staleTime: period.isCurrent ? CACHE_TTL.FIFTEEN_MINUTES : CACHE_TTL.FOREVER,
        enabled,
      }))
    ),
  });

  const points = useMemo<LoaderCohortPoint[]>(
    () =>
      periods.map((period, periodIdx) => {
        const total = totalsByKey.get(period.key) ?? null;
        const counts: Record<string, number | null> = {};
        const shares: Record<string, number | null> = {};

        loaders.forEach((loader, loaderIdx) => {
          const count = queries[periodIdx * loaders.length + loaderIdx]?.data?.total_hits ?? null;
          counts[loader.loader] = count;
          shares[loader.loader] = total !== null && total > 0 && count !== null ? (count / total) * 100 : null;
        });

        return { key: period.key, label: period.label, isCurrent: period.isCurrent, total, counts, shares };
      }),
    [periods, loaders, queries, totalsByKey]
  );

  const isLoading =
    loaderTags.isLoading || loaderCounts.isLoading || trend.isLoading || (enabled && queries.some((q) => q.isLoading));
  const error = loaderTags.error ?? loaderCounts.error ?? trend.error ?? queries.find((q) => q.error)?.error ?? null;

  return {
    points,
    loaders,
    totalCount: trend.totalCount,
    isLoading,
    error,
  };
}

async function fetchLoaderCombinationHits(projectType: BaseProjectType, since: number): Promise<SearchResults> {
  const fetchPage = (offset: number) =>
    modrinthFetcher<SearchResults>(
      buildModrinthSearchUrl({
        query: '',
        projectType,
        index: 'newest',
        offset,
        limit: COMBINATION_PAGE_SIZE,
        facets: [[`created_timestamp >= ${since}`]],
      })
    );

  const first = await fetchPage(0);
  if (!first) {
    throw new Error('Empty search response');
  }

  const total = first.total_hits;
  const target = Math.min(total, COMBINATION_MAX_PROJECTS);
  const hits: ProjectResult[] = [...first.hits];

  if (first.hits.length === COMBINATION_PAGE_SIZE && hits.length < target) {
    const offsets: number[] = [];
    for (let offset = first.hits.length; offset < target; offset += COMBINATION_PAGE_SIZE) {
      offsets.push(offset);
    }

    const pages = await Promise.all(offsets.map((offset) => fetchPage(offset)));
    for (const page of pages) {
      if (!page) {
        throw new Error('Empty search response');
      }
      hits.push(...page.hits);
    }
  }

  return { ...first, hits: hits.slice(0, target), total_hits: total };
}

/**
 * Loader combinations among projects created in the selected window.
 *
 * Search hits expose loaders through `categories`, so the type's loader tag
 * list is used to separate loaders from ordinary categories.
 *
 * @param projectType - Project type to analyze.
 * @param windowDays - Lookback window in days.
 */
export function useModrinthLoaderCombinations(projectType: BaseProjectType, windowDays = COMBINATION_WINDOW_DAYS) {
  const loaderTags = useModrinthLoaderTags();
  const { data: since } = useHourlyTimestampBucket(windowDays * 24 * 3600);

  const query = useQuery({
    queryKey: modrinthKeys.loaderCombinations(projectType, since ?? 0),
    enabled: Boolean(since),
    staleTime: CACHE_TTL.FIFTEEN_MINUTES,
    queryFn: () => fetchLoaderCombinationHits(projectType, since ?? 0),
  });

  const summary = useMemo<LoaderCombinationSummary | null>(() => {
    if (!query.data || !loaderTags.data) {
      return null;
    }

    const loaderNames = new Set(getPrimaryLoaderNames(loaderTags.data, projectType));
    const combinations = new Map<string, { loaders: string[]; count: number; projects: ProjectResult[] }>();

    for (const hit of query.data.hits) {
      const loaders = Array.from(new Set(hit.categories.filter((category) => loaderNames.has(category)))).sort((a, b) =>
        a.localeCompare(b)
      );
      const key = loaders.length > 0 ? loaders.join(' + ') : 'none';
      const existing = combinations.get(key);
      if (existing) {
        existing.count += 1;
        existing.projects.push(hit);
      } else {
        combinations.set(key, { loaders, count: 1, projects: [hit] });
      }
    }

    const projectCount = query.data.hits.length;
    const items: LoaderCombinationItem[] = Array.from(combinations.entries())
      .map(([key, value]) => ({
        key,
        loaders: value.loaders,
        count: value.count,
        sharePercent: projectCount > 0 ? (value.count / projectCount) * 100 : 0,
        projects: value.projects,
      }))
      .sort((a, b) => b.count - a.count);

    return { projectCount, totalCount: query.data.total_hits, items };
  }, [query.data, loaderTags.data, projectType]);

  return {
    summary,
    isLoading: !since || loaderTags.isLoading || query.isLoading,
    error: loaderTags.error ?? query.error,
  };
}
