'use client';

import { useState } from 'react';
import { Bar, BarChart, type BarShapeProps, CartesianGrid, LabelList, Rectangle, XAxis, YAxis } from 'recharts';

import { getPlatformColor, getPlatformLabel } from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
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

const CHART_CONFIG = {
  count: {
    label: 'Projects',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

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

  const chartHeight = Math.max(160, chartData.length * 40 + 24);

  return (
    <div className="space-y-2">
      {title && <div className="text-sm font-medium text-foreground">{title}</div>}
      {isLoading ? (
        <Skeleton style={{ height: chartHeight }} className="w-full rounded-md" />
      ) : (
        <ChartContainer config={CHART_CONFIG} style={{ height: chartHeight }} className="w-full">
          <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 96, left: 8, bottom: 4 }}>
            <CartesianGrid horizontal={false} />
            <YAxis
              dataKey="label"
              type="category"
              tickLine={false}
              axisLine={false}
              width={112}
              tick={{ fontSize: 12 }}
            />
            <XAxis type="number" hide />
            <ChartTooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value, _name, item) => (
                    <div className="flex w-full items-center justify-between gap-4 font-mono text-xs">
                      <span className="font-sans text-muted-foreground">{item.payload.label}</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {Number(value).toLocaleString('en-US')}
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Bar
              dataKey="count"
              radius={4}
              barSize={22}
              shape={(props: BarShapeProps) => (
                <Rectangle {...props} fill={(props.payload as { fill?: string } | undefined)?.fill ?? props.fill} />
              )}
            >
              <LabelList
                dataKey="summary"
                position="right"
                offset={8}
                className="fill-muted-foreground font-mono text-xs"
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </div>
  );
}

export function LoadersSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<LoaderProjectType>('mod');
  const loaderCounts = useModrinthLoaderCounts(selectedType);
  const pluginPlatforms = useModrinthCategoryCounts('plugin', PLUGIN_PLATFORMS, selectedType === 'plugin');
  const error = loaderCounts.error ?? (selectedType === 'plugin' ? pluginPlatforms.error : null);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.loaders.heading')}
        </Heading>
        {loaderCounts.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {t('insights.loaders.total', {
              count: formatCompactNumber(loaderCounts.totalCount),
              type: t(`categories.${selectedType}`).toLowerCase(),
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
        <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-xs">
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

          <Text variant="small" muted className="block text-xs">
            {t('insights.loaders.overlapNote')}
          </Text>
        </div>
      )}
    </section>
  );
}
