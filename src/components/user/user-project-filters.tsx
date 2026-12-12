'use client';

import { cn } from 'cn';
import { useMemo } from 'react';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { UserPortfolioStats } from '@/hooks/useModrinth';
import { useT } from '@/i18n/utils';

export type UserProjectSort = 'downloads' | 'followers' | 'updated' | 'newest' | 'pubDelayDesc' | 'pubDelayAsc';
export type LifecycleFilter = 'all' | 'active' | 'inactive' | 'archived';

const SORT_LABEL_KEYS: Record<UserProjectSort, string> = {
  downloads: 'user.sort.downloads',
  followers: 'user.sort.followers',
  updated: 'user.sort.updated',
  newest: 'user.sort.newest',
  pubDelayDesc: 'user.sort.pubDelayDesc',
  pubDelayAsc: 'user.sort.pubDelayAsc',
};

const TYPE_LABEL_KEYS: Record<string, string> = {
  all: 'categories.all',
  mod: 'categories.mod',
  modpack: 'categories.modpack',
  resourcepack: 'categories.resourcepack',
  shader: 'categories.shader',
  plugin: 'categories.plugin',
  datapack: 'categories.datapack',
};

interface UserProjectFiltersProps {
  stats: UserPortfolioStats;
  activeType: string;
  onTypeChange: (type: string) => void;
  lifecycleFilter: LifecycleFilter;
  onLifecycleChange: (filter: LifecycleFilter) => void;
  sortBy: UserProjectSort;
  onSortChange: (sort: UserProjectSort) => void;
}

export function UserProjectFilters({
  stats,
  activeType,
  onTypeChange,
  lifecycleFilter,
  onLifecycleChange,
  sortBy,
  onSortChange,
}: UserProjectFiltersProps) {
  const { t } = useT();

  const typeTabs = useMemo(() => {
    const entries = Object.entries(stats.typeCounts).sort((a, b) => b[1] - a[1]);
    return [{ type: 'all', count: stats.totalProjects }, ...entries.map(([type, count]) => ({ type, count }))];
  }, [stats.typeCounts, stats.totalProjects]);

  const sortOptions = useMemo(
    () =>
      (Object.entries(SORT_LABEL_KEYS) as Array<[UserProjectSort, string]>).map(([value, labelKey]) => ({
        value,
        label: t(labelKey),
      })),
    [t]
  );

  const lifecyclePills: Array<{ key: LifecycleFilter; label: string; count: number }> = [
    { key: 'active', label: t('user.filters.lifecycle.active'), count: stats.activeCount },
    { key: 'inactive', label: t('user.filters.lifecycle.inactive'), count: stats.inactiveCount },
    ...(stats.archivedCount > 0
      ? [{ key: 'archived' as const, label: t('user.filters.lifecycle.archived'), count: stats.archivedCount }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        {typeTabs.map(({ type, count }) => {
          const isActive = activeType === type;
          const labelKey = TYPE_LABEL_KEYS[type];
          const label = labelKey ? t(labelKey) : getPlatformLabel(type);
          return (
            <button
              key={type}
              type="button"
              onClick={() => onTypeChange(type)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                isActive
                  ? 'border-foreground/30 bg-foreground text-background'
                  : 'border-border bg-(--surface) text-muted-foreground hover:border-foreground/20 hover:text-foreground'
              )}
            >
              <span>{label}</span>
              <span className={cn('font-mono', isActive ? 'text-background/80' : 'text-muted-foreground')}>
                {count}
              </span>
            </button>
          );
        })}

        {stats.totalProjects > 0 && (
          <>
            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
            {lifecyclePills.map(({ key, label, count }) => {
              const isActive = lifecycleFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onLifecycleChange(isActive ? 'all' : key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-foreground/30 bg-foreground text-background'
                      : 'border-border bg-(--surface) text-muted-foreground hover:border-foreground/20 hover:text-foreground'
                  )}
                >
                  <span>{label}</span>
                  <span className={cn('font-mono', isActive ? 'text-background/80' : 'text-muted-foreground')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>

      <Select
        modal={false}
        value={sortBy}
        items={sortOptions}
        onValueChange={(value) => {
          if (value) {
            onSortChange(value as UserProjectSort);
          }
        }}
      >
        <SelectTrigger aria-label={t('user.filters.sortAria')} className="w-full sm:w-56">
          <span className="text-muted-foreground">{t('explorer.filters.sortPrefix')}</span>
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
    </div>
  );
}
