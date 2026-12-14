'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { PLUGIN_PLATFORMS, useModrinthCategoryCounts, useModrinthLoaderCounts } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { LoaderCountItem, LoaderProjectType } from '@/types/types';

const LOADER_TYPE_OPTIONS: readonly LoaderProjectType[] = ['mod', 'modpack', 'plugin', 'shader'] as const;

const FALLBACK_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

function LoaderBarChart({ title, items, isLoading }: { title?: string; items: LoaderCountItem[]; isLoading: boolean }) {
  const chartData = items.map((item, idx) => {
    const count = item.count ?? 0;
    const shareLabel = item.sharePercent !== null ? `${item.sharePercent.toFixed(0)}%` : '—';
    return {
      loader: item.loader,
      label: getPlatformLabel(item.loader),
      count,
      summary: `${formatCompactNumber(count)} (${shareLabel})`,
      fill: getPlatformColor(item.loader) ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    };
  });

  return <HorizontalBarChart title={title} data={chartData} isLoading={isLoading} />;
}

export function LoadersSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<LoaderProjectType>('mod');
  const loaderCounts = useModrinthLoaderCounts(selectedType);
  const pluginPlatforms = useModrinthCategoryCounts('plugin', PLUGIN_PLATFORMS, selectedType === 'plugin');
  const error = loaderCounts.error ?? (selectedType === 'plugin' ? pluginPlatforms.error : null);

  return (
    <section id="loaders" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.loaders.heading')}
        </Heading>
        {loaderCounts.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.loaders.total', {
              count: formatCompactNumber(loaderCounts.totalCount),
              type: t(`categories.${selectedType}`).toLowerCase(),
              n: (chunk) => <NumberTooltip value={loaderCounts.totalCount ?? 0}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {LOADER_TYPE_OPTIONS.map((type) => {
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

      {error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.loaders.error', { message: error.message })}
        </Text>
      ) : (
        <ChartPanel
          footer={
            <Text variant="small" muted className="block text-xs">
              {t('insights.loaders.overlapNote')}
            </Text>
          }
        >
          {selectedType === 'plugin' ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <LoaderBarChart
                title={t('insights.loaders.pluginLoader')}
                items={loaderCounts.items}
                isLoading={loaderCounts.isLoading}
              />
              <LoaderBarChart
                title={t('insights.loaders.pluginPlatform')}
                items={pluginPlatforms.items}
                isLoading={pluginPlatforms.isLoading}
              />
            </div>
          ) : (
            <LoaderBarChart items={loaderCounts.items} isLoading={loaderCounts.isLoading} />
          )}
        </ChartPanel>
      )}
    </section>
  );
}
