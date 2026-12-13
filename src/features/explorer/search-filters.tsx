'use client';

import { Search } from 'lucide-react';

import { Text } from '@/components/typography/text';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ProjectTypeFilter, SearchSortIndex } from '@/hooks/modrinth/client';
import { useT } from '@/i18n/utils';

export interface ExplorerFiltersState {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  limit: number;
}

export const DEFAULT_EXPLORER_FILTERS: ExplorerFiltersState = {
  query: '',
  projectType: 'all',
  index: 'newest',
  limit: 20,
};

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '100', label: '100' },
];

interface SearchFiltersProps {
  value: ExplorerFiltersState;
  onChange: (next: ExplorerFiltersState) => void;
}

export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const { t } = useT();

  const projectTypeOptions: Array<{ value: ProjectTypeFilter; label: string }> = [
    { value: 'all', label: t('categories.all') },
    { value: 'mod', label: t('categories.mod') },
    { value: 'modpack', label: t('categories.modpack') },
    { value: 'resourcepack', label: t('categories.resourcepack') },
    { value: 'shader', label: t('categories.shader') },
    { value: 'plugin', label: t('categories.plugin') },
    { value: 'datapack', label: t('categories.datapack') },
  ];

  const sortOptions: Array<{ value: SearchSortIndex; label: string }> = [
    { value: 'downloads', label: t('explorer.sort.downloads') },
    { value: 'follows', label: t('explorer.sort.follows') },
    { value: 'newest', label: t('explorer.sort.newest') },
    { value: 'updated', label: t('explorer.sort.updated') },
    { value: 'relevance', label: t('explorer.sort.relevance') },
  ];

  return (
    <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center">
      <div className="relative w-full sm:w-64 lg:w-96">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder={t('explorer.filters.searchPlaceholder')}
          aria-label={t('explorer.filters.searchAria')}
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
              onChange({ ...value, projectType: next as ProjectTypeFilter });
            }
          }}
        >
          <SelectTrigger aria-label={t('explorer.filters.typeAria')} className="w-52">
            <Text as="span" variant="inherit" className="text-muted-foreground">
              {t('explorer.filters.typePrefix')}
            </Text>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {projectTypeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <Text as="span" variant="inherit">
                  {option.label}
                </Text>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
          <SelectTrigger aria-label={t('explorer.filters.sortAria')} className="w-56">
            <Text as="span" variant="inherit" className="text-muted-foreground">
              {t('explorer.filters.sortPrefix')}
            </Text>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <Text as="span" variant="inherit">
                  {option.label}
                </Text>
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
          <SelectTrigger aria-label={t('explorer.filters.limitAria')} className="w-36">
            <Text as="span" variant="inherit" className="text-muted-foreground">
              {t('explorer.filters.limitPrefix')}
            </Text>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {PAGE_SIZE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <Text as="span" variant="inherit">
                  {option.label}
                </Text>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
