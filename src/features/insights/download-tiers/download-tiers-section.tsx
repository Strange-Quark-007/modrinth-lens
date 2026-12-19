'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import {
  type DownloadTierKey,
  useModrinthDownloadTierProjects,
  useModrinthDownloadTiers,
} from '@/hooks/modrinth/useDownloadTiers';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatPercent } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

import { ProjectsBucketCard } from '../projects-bucket-card';

import { DOWNLOAD_TIER_COLORS, DownloadTierChart, type DownloadTierDatum } from './download-tier-chart';

export function DownloadTiersSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [selectedTier, setSelectedTier] = useState<DownloadTierKey | null>(null);
  const tracker = useModrinthDownloadTiers(selectedType);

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
  const projectsQuery = useModrinthDownloadTierProjects(selectedType, selectedTierDatum?.key ?? null);
  const projects = projectsQuery.data?.pages.flatMap((page) => page.hits) ?? [];
  const projectsTotalCount = projectsQuery.data?.pages[0]?.total_hits ?? selectedTierDatum?.count ?? 0;

  const exportCsv: CsvExportConfig = {
    filename: `download-tiers-${selectedType}.csv`,
    headers: ['tier', 'projects', 'share_percent'],
    rows: chartData.map((item) => [item.label, item.count, Number(item.sharePercent.toFixed(2))]),
  };

  function handleTypeSelect(value: ProjectTypeFilter) {
    setSelectedType(value);
    setSelectedTier(null);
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

      <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={handleTypeSelect} />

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
            <DownloadTierChart
              data={chartData}
              onBarClick={(datum) => setSelectedTier((current) => (current === datum.key ? null : datum.key))}
            />
          </ChartPanel>

          {selectedTierDatum && (
            <ProjectsBucketCard
              label={selectedTierDatum.label}
              count={selectedTierDatum.count}
              color={selectedTierDatum.fill}
              projects={projects}
              totalCount={projectsTotalCount}
              showType={selectedType === 'all'}
              isLoading={projectsQuery.isLoading}
              error={projectsQuery.error}
              hasNextPage={projectsQuery.hasNextPage}
              isFetchingNextPage={projectsQuery.isFetchingNextPage}
              onLoadMore={() => void projectsQuery.fetchNextPage()}
              onClose={() => setSelectedTier(null)}
            />
          )}
        </div>
      )}
    </section>
  );
}
