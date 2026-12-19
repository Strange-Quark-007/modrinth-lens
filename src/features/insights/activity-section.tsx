'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { CHART_PALETTE } from '@/constants/constants';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import {
  type ActivityBucketKey,
  useModrinthActivityBreakdown,
  useModrinthActivityBucketProjects,
} from '@/hooks/modrinth/useProjectTrends';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatPercent } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

import { ProjectsBucketCard } from './projects-bucket-card';

const ACTIVITY_COLORS: Record<ActivityBucketKey, string> = {
  last30d: CHART_PALETTE.emerald,
  oneTo3m: CHART_PALETTE.sky,
  threeTo6m: CHART_PALETTE.violet,
  sixTo12m: CHART_PALETTE.amber,
  oneTo2y: CHART_PALETTE.orange,
  over2y: CHART_PALETTE.rose,
};

export function ActivitySection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [selectedBucket, setSelectedBucket] = useState<ActivityBucketKey | null>(null);
  const activity = useModrinthActivityBreakdown(selectedType);
  const projectsQuery = useModrinthActivityBucketProjects(selectedType, selectedBucket);
  const projects = projectsQuery.data?.pages.flatMap((page) => page.hits) ?? [];

  const chartData = activity.items.map((item) => {
    const count = item.count ?? 0;
    const shareLabel = item.sharePercent !== null ? formatPercent(item.sharePercent) : '—';
    return {
      key: item.key,
      label: t(`insights.activity.bucket.${item.key}`),
      count,
      summary: `${formatCompactNumber(count)} (${shareLabel})`,
      fill: ACTIVITY_COLORS[item.key],
    };
  });

  const selectedBucketDatum = selectedBucket ? chartData.find((item) => item.key === selectedBucket) : undefined;
  const projectsTotalCount = projectsQuery.data?.pages[0]?.total_hits ?? selectedBucketDatum?.count ?? 0;

  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();

  const exportCsv: CsvExportConfig = {
    filename: `project-activity-${selectedType}.csv`,
    headers: ['activity_window', 'projects', 'share_percent'],
    rows: activity.items.map((item) => [
      t(`insights.activity.bucket.${item.key}`),
      item.count ?? 0,
      item.sharePercent !== null ? Number(item.sharePercent.toFixed(2)) : '',
    ]),
  };

  function handleTypeSelect(value: ProjectTypeFilter) {
    setSelectedType(value);
    setSelectedBucket(null);
  }

  return (
    <section id="activity" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.activity.heading')}
        </Heading>
        {activity.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.activity.total', {
              count: formatCompactNumber(activity.totalCount),
              type: typeLabel,
              n: (chunk) => <NumberTooltip value={activity.totalCount ?? 0}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <CategoryPills options={PROJECT_TYPE_FILTERS} selected={selectedType} onSelect={handleTypeSelect} />

      {activity.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.activity.error', { message: activity.error.message })}
        </Text>
      ) : (
        <div className={selectedBucketDatum ? 'grid gap-4 lg:grid-cols-[1.15fr_1fr]' : undefined}>
          <ChartPanel
            exportCsv={exportCsv}
            footer={
              <Text variant="small" muted className="block text-xs">
                {t('insights.activity.note')}
              </Text>
            }
          >
            <HorizontalBarChart
              data={chartData}
              rightMargin={104}
              isLoading={activity.isLoading}
              onBarClick={(datum) => setSelectedBucket((current) => (current === datum.key ? null : datum.key))}
            />
          </ChartPanel>

          {selectedBucketDatum && (
            <ProjectsBucketCard
              label={selectedBucketDatum.label}
              count={selectedBucketDatum.count}
              color={selectedBucketDatum.fill}
              projects={projects}
              totalCount={projectsTotalCount}
              showType={selectedType === 'all'}
              isLoading={projectsQuery.isLoading}
              error={projectsQuery.error}
              hasNextPage={projectsQuery.hasNextPage}
              isFetchingNextPage={projectsQuery.isFetchingNextPage}
              onLoadMore={() => void projectsQuery.fetchNextPage()}
              onClose={() => setSelectedBucket(null)}
            />
          )}
        </div>
      )}
    </section>
  );
}
