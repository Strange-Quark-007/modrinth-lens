'use client';

import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { CHART_AXIS_TICK, CHART_TOOLTIP_CURSOR, ChartPanel } from '@/components/charts/chart-panel';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import {
  type CreationRange,
  type CreationTrendPoint,
  useModrinthCreationTrend,
} from '@/hooks/modrinth/useProjectTrends';
import { useT } from '@/i18n/utils';
import { formatCompactNumber } from '@/lib/format';
import type { ProjectTypeFilter } from '@/types/types';

const TYPE_OPTIONS: ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];
const RANGE_OPTIONS: readonly CreationRange[] = ['6m', '1y', '2y', 'all'] as const;

const CREATION_CHART_CONFIG = {
  count: {
    label: 'Created',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export function CreationTrendSection() {
  const { t, richT } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [range, setRange] = useState<CreationRange>('1y');

  const trend = useModrinthCreationTrend(selectedType, range);
  const rangeOptions = RANGE_OPTIONS.map((value) => ({
    value,
    label: t(`insights.creation.range.${value}`),
  }));

  const typeLabel =
    selectedType === 'all' ? t('insights.creation.allTypes') : t(`categories.${selectedType}`).toLowerCase();

  return (
    <section id="creation-trend" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.creation.heading')}
        </Heading>
        {trend.totalCount !== null && (
          <Text variant="small" muted className="font-mono text-sm">
            {richT('insights.creation.total', {
              count: formatCompactNumber(trend.totalCount),
              type: typeLabel,
              n: (chunk) => <NumberTooltip value={trend.totalCount ?? 0}>{chunk}</NumberTooltip>,
            })}
          </Text>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        <Select
          modal={false}
          value={range}
          items={rangeOptions}
          onValueChange={(value) => {
            if (value) {
              setRange(value as CreationRange);
            }
          }}
        >
          <SelectTrigger aria-label={t('insights.creation.rangeAria')} className="w-full sm:w-52 md:w-64">
            <span className="text-muted-foreground">{t('insights.creation.rangePrefix')}</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {rangeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {trend.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.creation.error', { message: trend.error.message })}
        </Text>
      ) : (
        <ChartPanel
          isLoading={trend.isLoading}
          skeletonClassName="h-[240px] w-full rounded-md"
          footer={
            <Text variant="small" muted className="block text-xs">
              {t('insights.creation.note')}
            </Text>
          }
        >
          <ChartContainer config={CREATION_CHART_CONFIG} className="h-[240px] w-full">
            <AreaChart data={trend.points} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
              <defs>
                <linearGradient id="creationFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-count)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-count)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART_AXIS_TICK} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={48}
                tick={CHART_AXIS_TICK}
                tickFormatter={(value) => formatCompactNumber(Number(value))}
              />
              <ChartTooltip
                cursor={CHART_TOOLTIP_CURSOR}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, _name, item) => {
                      const payload = item.payload as CreationTrendPoint;
                      return (
                        <div className="flex w-full items-center justify-between gap-4 font-mono text-xs">
                          <span className="font-sans text-muted-foreground">
                            {payload.label}
                            {payload.isCurrent ? ` (${t('insights.creation.inProgress')})` : ''}
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {Number(value).toLocaleString('en-US')}
                          </span>
                        </div>
                      );
                    }}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="var(--color-count)"
                strokeWidth={2}
                fill="url(#creationFill)"
                dot={{ r: 3, fill: 'var(--color-count)', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ChartContainer>
        </ChartPanel>
      )}
    </section>
  );
}
