'use client';

import { useRouter } from 'next/navigation';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';
import { useModrinthProjectTypeCounts } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

import { LoadersSection } from './loaders-section';
import { PublicationTimesSection } from './publication-times-section';
import { VersionSupportSection } from './version-support-section';

const TYPE_COLORS: Record<BaseProjectType, string> = {
  mod: '#10b981',
  resourcepack: '#0ea5e9',
  datapack: '#f59e0b',
  modpack: '#8b5cf6',
  shader: '#f43f5e',
  plugin: '#14b8a6',
};

export function InsightsPage() {
  const { t } = useT();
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
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-border pb-6">
        <Heading level={1} className="text-3xl font-semibold tracking-tight">
          {t('insights.title')}
        </Heading>
        <Paragraph className="max-w-2xl text-base text-muted-foreground">{t('insights.description')}</Paragraph>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.composition.heading')}
          </Heading>
          {typeCounts.isLoading ? (
            <Skeleton className="h-5 w-44" />
          ) : (
            typeCounts.totalCount !== null && (
              <Text variant="small" muted className="font-mono text-sm">
                {t('insights.composition.total', { count: formatCompactNumber(typeCounts.totalCount) })}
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

      <LoadersSection />

      <VersionSupportSection />

      <PublicationTimesSection />
    </div>
  );
}
