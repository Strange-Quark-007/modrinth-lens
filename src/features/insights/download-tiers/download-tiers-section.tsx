'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { BASE_PROJECT_TYPES, PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import {
  type DownloadTierKey,
  useModrinthDownloadTierMatrix,
  useModrinthDownloadTierProjects,
  useModrinthDownloadTiers,
} from '@/hooks/modrinth/useDownloadTiers';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatPercent } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

import { ProjectsBucketCard } from '../projects-bucket-card';
import { BucketTypeMatrixTable, type ChartViewMode, ChartViewToggle } from '../shared/bucket-type-matrix-table';

import { DOWNLOAD_TIER_COLORS, DownloadTierChart, type DownloadTierDatum } from './download-tier-chart';

export function DownloadTiersSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [selectedTier, setSelectedTier] = useState<DownloadTierKey | null>(null);
  const [selectedCellType, setSelectedCellType] = useState<ProjectTypeFilter>('all');
  const [viewMode, setViewMode] = useState<ChartViewMode>('chart');
  const isTableMode = selectedType === 'all' && viewMode === 'table';
  const tracker = useModrinthDownloadTiers(selectedType);
  const matrix = useModrinthDownloadTierMatrix(isTableMode);

  const chartData: DownloadTierDatum[] = tracker.items
    .filter(
      (item): item is typeof item & { count: number; sharePercent: number } =>
        item.count !== null && item.sharePercent !== null
    )
    .map((item) => ({
      key: item.key,
      label: t(`insights.downloadTiers.bucket.${item.key}`),
      count: item.count,
      sharePercent: item.sharePercent,
      summary: `${formatPercent(item.sharePercent)} · ${formatCompactNumber(item.count)}`,
      fill: DOWNLOAD_TIER_COLORS[item.key],
    }));

  const selectedTierDatum = selectedTier ? chartData.find((item) => item.key === selectedTier) : undefined;
  const activeBucketType = isTableMode ? selectedCellType : selectedType;
  const projectsQuery = useModrinthDownloadTierProjects(activeBucketType, selectedTierDatum?.key ?? null);
  const projects = projectsQuery.data?.pages.flatMap((page) => page.hits) ?? [];
  const selectedCellCount =
    isTableMode && selectedTierDatum && selectedCellType !== 'all'
      ? (matrix.byTier[selectedTierDatum.key]?.[selectedCellType] ?? selectedTierDatum.count)
      : (selectedTierDatum?.count ?? 0);
  const projectsTotalCount = projectsQuery.data?.pages[0]?.total_hits ?? selectedCellCount;

  const matrixRows = chartData.map((item) => ({
    key: item.key,
    label: item.label,
    color: item.fill,
    totalCount: item.count,
    sharePercent: item.sharePercent,
    byType: matrix.byTier[item.key] ?? {},
  }));

  const exportCsv: CsvExportConfig = isTableMode
    ? {
        filename: 'download-tiers-all-by-type.csv',
        headers: ['tier', 'projects', 'share_percent', ...BASE_PROJECT_TYPES],
        rows: matrixRows.map((row) => [
          row.label,
          row.totalCount,
          Number(row.sharePercent.toFixed(2)),
          ...BASE_PROJECT_TYPES.map((type) => row.byType[type] ?? ''),
        ]),
      }
    : {
        filename: `download-tiers-${selectedType}.csv`,
        headers: ['tier', 'projects', 'share_percent'],
        rows: chartData.map((item) => [item.label, item.count, Number(item.sharePercent.toFixed(2))]),
      };

  function handleTypeSelect(value: ProjectTypeFilter) {
    setSelectedType(value);
    setSelectedTier(null);
    setSelectedCellType('all');
    if (value !== 'all') {
      setViewMode('chart');
    }
  }

  function handleSelectCell(key: DownloadTierKey, type: ProjectTypeFilter) {
    if (selectedTier === key && selectedCellType === type) {
      setSelectedTier(null);
      setSelectedCellType('all');
      return;
    }
    setSelectedTier(key);
    setSelectedCellType(type);
  }

  return (
    <section id="download-tiers" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="max-w-3xl space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.downloadTiers.heading')}
          </Heading>
          <Text variant="small" muted className="block text-sm leading-relaxed">
            {t('insights.downloadTiers.description')}
          </Text>
        </div>
        {tracker.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {t('insights.downloadTiers.total', { count: formatCompactNumber(tracker.totalCount) })}
          </Text>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={handleTypeSelect} />
        {selectedType === 'all' && <ChartViewToggle value={viewMode} onChange={setViewMode} />}
      </div>

      {tracker.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.downloadTiers.error', { message: tracker.error.message })}
        </Text>
      ) : (
        <div className={selectedTierDatum ? 'grid gap-4 lg:grid-cols-[1.15fr_1fr]' : undefined}>
          <ChartPanel
            isLoading={tracker.isLoading}
            skeletonClassName="h-[304px] w-full rounded-md"
            exportCsv={exportCsv}
            footer={
              <Text variant="small" muted className="block text-xs">
                {t('insights.downloadTiers.note')}
              </Text>
            }
          >
            {isTableMode ? (
              <BucketTypeMatrixTable
                rows={matrixRows}
                selectedKey={selectedTier}
                selectedType={selectedCellType}
                onSelectCell={handleSelectCell}
                isLoadingMatrix={matrix.isLoading}
                ariaLabel={t('insights.downloadTiers.heading')}
              />
            ) : (
              <DownloadTierChart
                data={chartData}
                onBarClick={(datum) => {
                  setSelectedCellType('all');
                  setSelectedTier((current) => (current === datum.key ? null : datum.key));
                }}
              />
            )}
          </ChartPanel>

          {selectedTierDatum && (
            <ProjectsBucketCard
              label={
                activeBucketType === 'all'
                  ? selectedTierDatum.label
                  : `${selectedTierDatum.label} · ${t(`categories.${activeBucketType}`)}`
              }
              count={selectedCellCount}
              color={selectedTierDatum.fill}
              projects={projects}
              totalCount={projectsTotalCount}
              showType={activeBucketType === 'all'}
              isLoading={projectsQuery.isLoading}
              error={projectsQuery.error}
              hasNextPage={projectsQuery.hasNextPage}
              isFetchingNextPage={projectsQuery.isFetchingNextPage}
              onLoadMore={() => void projectsQuery.fetchNextPage()}
              onClose={() => {
                setSelectedTier(null);
                setSelectedCellType('all');
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
