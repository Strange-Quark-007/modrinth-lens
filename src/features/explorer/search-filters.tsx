'use client';

import { Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useT } from '@/i18n/utils';
import type { ProjectTypeFilter, SearchSortIndex } from '@/types/types';

export interface ExplorerFiltersState {
  query: string;
  projectType: ProjectTypeFilter;
  loader: string | null;
  index: SearchSortIndex;
  limit: number;
}

export const DEFAULT_EXPLORER_FILTERS: ExplorerFiltersState = {
  query: '',
  projectType: 'all',
  loader: null,
  index: 'newest',
  limit: 20,
};

interface SelectOption<T extends string> {
  value: T;
  label: string;
}

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

interface SearchFiltersProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
  loaderOptions: SelectOption<string>[];
}

export function SearchFilters({ value, onChange, loaderOptions }: SearchFiltersProps) {
  const { t } = useT();

  const projectTypeOptions: SelectOption<ProjectTypeFilter>[] = [
    { value: 'all', label: t('categories.all') },
    { value: 'mod', label: t('categories.mod') },
    { value: 'modpack', label: t('categories.modpack') },
    { value: 'resourcepack', label: t('categories.resourcepack') },
    { value: 'shader', label: t('categories.shader') },
    { value: 'plugin', label: t('categories.plugin') },
    { value: 'datapack', label: t('categories.datapack') },
  ];

  const sortOptions: SelectOption<SearchSortIndex>[] = [
    { value: 'downloads', label: t('label.downloads') },
    { value: 'follows', label: t('label.followers') },
    { value: 'newest', label: t('label.recentlyPublished') },
    { value: 'updated', label: t('label.recentlyUpdated') },
    { value: 'relevance', label: t('label.relevance') },
  ];

  const loaderItems: SelectOption<string>[] = [{ value: 'all', label: t('label.allLoaders') }, ...loaderOptions];

  return (
    <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center">
      <div className="relative w-full sm:w-64 lg:w-96">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder={t('explorer.filters.searchPlaceholder')}
          aria-label={t('aria.searchProjects')}
          className="pl-8 text-sm md:text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full">
        <Select
          modal={false}
          value={value.projectType}
          items={projectTypeOptions}
          onValueChange={(next) => {
            if (next) {
              onChange({ ...value, projectType: next as ProjectTypeFilter, loader: null });
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.projectType')} label={t('label.type')} className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {projectTypeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {loaderItems.length > 1 && (
          <Select
            modal={false}
            value={value.loader ?? 'all'}
            items={loaderItems}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, loader: next === 'all' ? null : next });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.loader')} label={t('label.loader')} className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {loaderItems.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Select
            modal={false}
            value={value.index}
            items={sortOptions}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, index: next as SearchSortIndex });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.sortBy')} label={t('label.sort')} className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            modal={false}
            value={String(value.limit)}
            items={PAGE_SIZE_OPTIONS}
            onValueChange={(next) => {
              if (next) {
                onChange({ ...value, limit: Number(next) });
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.resultsPerPage')} label={t('label.limit')} className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
