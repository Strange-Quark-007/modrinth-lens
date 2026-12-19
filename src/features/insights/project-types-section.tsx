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
import type { CsvExportConfig } from '@/lib/csv';
import { formatCompactNumber, formatPercent } from '@/lib/format';

import { PROJECT_TYPE_COLORS } from './project-type-colors';

export function ProjectTypesSection() {
  const { t, richT } = useT();
  const router = useRouter();
  const typeCounts = useModrinthProjectTypeCounts();

  const chartData = typeCounts.items.map((item) => {
    const count = item.count ?? 0;
    const shareLabel = item.sharePercent !== null ? formatPercent(item.sharePercent) : '—';
    return {
      type: item.type,
      label: t(`categories.${item.type}`),
      count,
      summary: `${formatCompactNumber(count)} (${shareLabel})`,
      fill: PROJECT_TYPE_COLORS[item.type],
    };
  });

  const exportCsv: CsvExportConfig = {
    filename: 'project-types.csv',
    headers: ['project_type', 'label', 'projects', 'share_percent'],
    rows: typeCounts.items.map((item) => [
      item.type,
      t(`categories.${item.type}`),
      item.count ?? 0,
      item.sharePercent !== null ? Number(item.sharePercent.toFixed(2)) : '',
    ]),
  };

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
          exportCsv={exportCsv}
          isLoading={false}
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
