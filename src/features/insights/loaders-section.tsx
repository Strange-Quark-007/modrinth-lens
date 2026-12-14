'use client';

import { useMemo, useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { HorizontalBarChart } from '@/components/charts/horizontal-bar-chart';
import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { useModrinthCategoryCounts, useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import { getLoaderNamesForType } from '@/lib/loader-tags';
import type { LoaderCountItem, LoaderProjectType } from '@/types/types';

const LOADER_TYPE_OPTIONS: readonly LoaderProjectType[] = ['mod', 'modpack', 'plugin', 'shader'] as const;

/**
 * Proxy/server-platform subset of the plugin loaders.
 *
 * The tag API reports these as regular plugin loaders, so this grouping is
 * presentation-only. Unknown new tags stay in the main loader chart.
 */
const PLUGIN_PLATFORM_TAGS: readonly string[] = ['bungeecord', 'geyser', 'velocity', 'waterfall'];

const FALLBACK_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

interface LoaderBarChartProps {
  title?: string;
  items: LoaderCountItem[];
  isLoading: boolean;
  /** Hide rows whose share rounds to 0%. Defaults to half a percent. */
  minSharePercent?: number;
}

function LoaderBarChart({ title, items, isLoading, minSharePercent = 0.5 }: LoaderBarChartProps) {
  const chartData = items
    .filter((item) => item.sharePercent === null || item.sharePercent >= minSharePercent)
    .map((item, idx) => {
      const count = item.count ?? 0;
      const shareLabel =
        item.sharePercent !== null ? `${item.sharePercent.toFixed(item.sharePercent < 1 ? 1 : 0)}%` : '—';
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
  const loaderTags = useModrinthLoaderTags();

  const typeLoaders = useMemo(
    () => getLoaderNamesForType(loaderTags.data ?? undefined, selectedType),
    [loaderTags.data, selectedType]
  );
  const { loaderNames, platformNames } = useMemo(() => {
    const platformTags = new Set(PLUGIN_PLATFORM_TAGS);
    return {
      loaderNames: typeLoaders.filter((name) => !platformTags.has(name)),
      platformNames: typeLoaders.filter((name) => platformTags.has(name)),
    };
  }, [typeLoaders]);

  const loaderCounts = useModrinthCategoryCounts(selectedType, loaderNames);
  const platformCounts = useModrinthCategoryCounts(
    'plugin',
    platformNames,
    selectedType === 'plugin' && platformNames.length > 0
  );
  const error = loaderTags.error ?? loaderCounts.error ?? (selectedType === 'plugin' ? platformCounts.error : null);
  const isLoaderLoading = loaderTags.isLoading || loaderCounts.isLoading;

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
                isLoading={isLoaderLoading}
              />
              <LoaderBarChart
                title={t('insights.loaders.pluginPlatform')}
                items={platformCounts.items}
                isLoading={loaderTags.isLoading || platformCounts.isLoading}
                minSharePercent={0}
              />
            </div>
          ) : (
            <LoaderBarChart items={loaderCounts.items} isLoading={isLoaderLoading} />
          )}
        </ChartPanel>
      )}
    </section>
  );
}
