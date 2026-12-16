'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { CategoryPills } from '@/components/filters/category-pills';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LOADER_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useModrinthLoaderCombinations } from '@/hooks/modrinth/useLoaderTrends';
import { useT } from '@/i18n/utils';
import { formatCompactNumber, formatPercent } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

import { ProjectsBucketCard } from './projects-bucket-card';

const COMBINATION_WINDOWS = [
  { days: 30, key: '30d' },
  { days: 60, key: '60d' },
  { days: 90, key: '90d' },
  { days: 180, key: '180d' },
  { days: 365, key: '1y' },
] as const;

const MAX_COMBINATION_BARS = 10;

export function LoaderCombinationsSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<BaseProjectType>('mod');
  const [windowDays, setWindowDays] = useState<number>(30);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const combinations = useModrinthLoaderCombinations(selectedType, windowDays);
  const summary = combinations.summary;
  const selectedItem = selectedKey ? summary?.items.find((item) => item.key === selectedKey) : undefined;

  const combinationData = useMemo(
    () =>
      (summary?.items ?? []).slice(0, MAX_COMBINATION_BARS).map((item) => {
        const firstLoader = item.loaders[0];
        let label: string;
        if (item.loaders.length === 0) {
          label = t('insights.loaderTrends.combination.none');
        } else if (item.loaders.length === 1) {
          label = t('insights.loaderTrends.combination.singleOnly', {
            loader: getPlatformLabel(item.loaders[0]),
          });
        } else {
          label = item.loaders.map((loader) => getPlatformLabel(loader)).join(' + ');
        }

        return {
          key: item.key,
          label,
          count: item.count,
          summary: `${formatPercent(item.sharePercent)} · ${formatCompactNumber(item.count)}`,
          fill: (firstLoader ? getPlatformColor(firstLoader) : undefined) ?? 'var(--chart-1)',
        };
      }),
    [summary, t]
  );

  const windowOptions = COMBINATION_WINDOWS.map((window) => ({
    value: String(window.days),
    label: t(`insights.loaderTrends.combination.range.${window.key}`),
  }));
  const selectedWindowLabel = windowOptions.find((option) => option.value === String(windowDays))?.label ?? '';
  const selectedDatum = selectedKey ? combinationData.find((row) => row.key === selectedKey) : undefined;

  return (
    <section id="loader-combinations" className="scroll-mt-20 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.loaderTrends.combination.heading')}
          </Heading>
          <Text variant="small" muted className="block text-sm">
            {t('insights.loaderTrends.combination.description', {
              count: summary ? formatCompactNumber(summary.projectCount) : '…',
              window: selectedWindowLabel,
            })}
          </Text>
        </div>

        <Select
          modal={false}
          value={String(windowDays)}
          items={windowOptions}
          onValueChange={(value) => {
            if (value) {
              setWindowDays(Number(value));
              setSelectedKey(null);
            }
          }}
        >
          <SelectTrigger aria-label={t('aria.timeRange')} label={t('label.range')} className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {windowOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <CategoryPills
        options={LOADER_PROJECT_TYPES}
        selected={selectedType}
        onSelect={(value) => {
          setSelectedType(value);
          setSelectedKey(null);
        }}
      />

      {combinations.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.loaderTrends.error', { message: combinations.error.message })}
        </Text>
      ) : (
        <div className={selectedItem ? 'grid gap-4 lg:grid-cols-[1.15fr_1fr]' : undefined}>
          <ChartPanel
            isLoading={combinations.isLoading}
            footer={
              <div className="space-y-1">
                <Text variant="small" muted className="block text-xs">
                  {t('insights.loaderTrends.combination.note')}
                </Text>
                {summary && summary.projectCount < summary.totalCount && (
                  <Text variant="small" muted className="block text-xs">
                    {t('insights.loaderTrends.combination.sampled', {
                      sample: formatCompactNumber(summary.projectCount),
                      total: formatCompactNumber(summary.totalCount),
                    })}
                  </Text>
                )}
              </div>
            }
          >
            {combinationData.length > 0 ? (
              <HorizontalBarChart
                data={combinationData}
                rightMargin={120}
                labelWidth={160}
                barClassName="cursor-pointer"
                onBarClick={(datum) => setSelectedKey((current) => (current === datum.key ? null : datum.key))}
              />
            ) : (
              <Text variant="small" muted>
                {t('insights.loaderTrends.combination.empty')}
              </Text>
            )}
          </ChartPanel>

          {selectedItem && selectedDatum && (
            <ProjectsBucketCard
              label={selectedDatum.label}
              count={selectedItem.count}
              color={selectedDatum.fill}
              projects={selectedItem.projects}
              totalCount={selectedItem.count}
              isLoading={combinations.isLoading}
              error={combinations.error}
              hasNextPage={false}
              isFetchingNextPage={false}
              onLoadMore={() => undefined}
              onClose={() => setSelectedKey(null)}
            />
          )}
        </div>
      )}
    </section>
  );
}
