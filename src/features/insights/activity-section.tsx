'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { type ActivityBucketKey, useModrinthActivityBreakdown } from '@/hooks/modrinth/useProjectTrends';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

const TYPE_OPTIONS: ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];

const ACTIVITY_COLORS: Record<ActivityBucketKey, string> = {
  last30d: '#10b981',
  oneTo3m: '#0ea5e9',
  threeTo6m: '#8b5cf6',
  sixTo12m: '#f59e0b',
  oneTo2y: '#f97316',
  over2y: '#f43f5e',
};

export function ActivitySection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const activity = useModrinthActivityBreakdown(selectedType);

  const chartData = activity.items.map((item) => {
    const count = item.count ?? 0;
    const shareLabel = item.sharePercent !== null ? `${item.sharePercent.toFixed(1)}%` : '—';
    return {
      key: item.key,
      label: t(`insights.activity.bucket.${item.key}`),
      count,
      summary: `${formatCompactNumber(count)} (${shareLabel})`,
      fill: ACTIVITY_COLORS[item.key],
    };
  });

  const typeLabel =
    selectedType === 'all' ? t('insights.activity.allTypes') : t(`categories.${selectedType}`).toLowerCase();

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

      <div className="flex flex-wrap items-center gap-1.5">
        {TYPE_OPTIONS.map((type) => {
          const isActive = selectedType === type;
          return (
            <Button
              key={type}
              type="button"
              variant={isActive ? 'default' : 'outline'}
              size="xs"
              onClick={() => setSelectedType(type)}
              className="rounded-full px-3"
            >
              {t(`categories.${type}`)}
            </Button>
          );
        })}
      </div>

      {activity.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.activity.error', { message: activity.error.message })}
        </Text>
      ) : (
        <ChartPanel
          footer={
            <Text variant="small" muted className="block text-xs">
              {t('insights.activity.note')}
            </Text>
          }
        >
          <HorizontalBarChart data={chartData} rightMargin={104} isLoading={activity.isLoading} />
        </ChartPanel>
      )}
    </section>
  );
}
