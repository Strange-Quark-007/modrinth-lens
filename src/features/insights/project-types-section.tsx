'use client';

import { useRouter } from 'next/navigation';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthProjectTypeCounts } from '@/hooks/modrinth/useProjectCounts';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

const TYPE_COLORS: Record<BaseProjectType, string> = {
  mod: '#10b981',
  resourcepack: '#0ea5e9',
  datapack: '#f59e0b',
  modpack: '#8b5cf6',
  shader: '#f43f5e',
  plugin: '#14b8a6',
};

export function ProjectTypesSection() {
  const { t, richT } = useT();
  const router = useRouter();
  const typeCounts = useModrinthProjectTypeCounts();

  const chartData = typeCounts.items.map((item) => {
    const count = item.count ?? 0;
    const shareLabel = item.sharePercent !== null ? `${item.sharePercent.toFixed(1)}%` : '—';
    return {
      type: item.type,
      label: t(`categories.${item.type}`),
      count,
      summary: `${formatCompactNumber(count)} (${shareLabel})`,
      fill: TYPE_COLORS[item.type],
    };
  });

  return (
    <section id="project-types" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.composition.heading')}
        </Heading>
        {typeCounts.isLoading ? (
          <Skeleton className="h-5 w-44" />
        ) : (
          typeCounts.totalCount !== null && (
            <Text variant="small" muted className="font-mono text-sm">
              {richT('insights.composition.total', {
                count: formatCompactNumber(typeCounts.totalCount),
                n: (chunk) => <NumberTooltip value={typeCounts.totalCount ?? 0}>{chunk}</NumberTooltip>,
              })}
            </Text>
          )
        )}
      </div>

      {typeCounts.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.composition.error', { message: typeCounts.error.message })}
        </Text>
      ) : (
        <ChartPanel
          className="space-y-3"
          footer={
            <Text variant="small" muted className="block text-xs">
              {t('insights.composition.overlapNote')}
            </Text>
          }
        >
          <HorizontalBarChart
            data={chartData}
            height={240}
            rightMargin={104}
            isLoading={typeCounts.isLoading}
            barClassName="cursor-pointer"
            onBarClick={(datum) => router.push(`/explorer?type=${datum.type}`)}
          />
        </ChartPanel>
      )}
    </section>
  );
}
