'use client';

import { useState } from 'react';

import { ExportCsvButton } from '@/components/charts/export-csv-button';
import { CategoryPills } from '@/components/filters/category-pills';
import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CHART_COLORS } from '@/constants/constants';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useModrinthRecentVersionSupport } from '@/hooks/modrinth/useVersionSupport';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatPercent, formatRelativeTime } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

import { VersionSupportChart, type VersionSupportDatum } from './version-support-chart';

const CARD_COUNT = 4;
const RELEASE_COUNT_OPTIONS = [5, 10, 15] as const;

export function VersionSupportSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<BaseProjectType>('mod');
  const [releaseCount, setReleaseCount] = useState<number>(10);
  const versionSupport = useModrinthRecentVersionSupport(selectedType, releaseCount);
  const nowMs = useNowMs();

  if (!versionSupport.isLoading && !versionSupport.isAvailable) {
    return null;
  }

  const releaseOptions = RELEASE_COUNT_OPTIONS.map((value) => ({
    value: String(value),
    label: t('insights.versionSupport.releaseCount', { count: value }),
  }));

  const chartData: VersionSupportDatum[] = versionSupport.items
    .filter((item): item is typeof item & { percent: number } => item.percent !== null)
    .map((item, idx) => ({
      series: item.release.series,
      percent: item.percent,
      supportedCount: item.supportedCount,
      totalCount: item.totalCount,
      releasedLabel: t('label.released', { time: formatRelativeTime(item.release.date, nowMs) }),
      summary: formatPercent(item.percent),
      fill: CHART_COLORS[idx % CHART_COLORS.length],
    }));

  return (
    <section id="version-support" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('stats.versionSupport.heading')}
        </Heading>
        <Text variant="small" muted className="text-sm">
          {t('insights.versionSupport.subtitle', { type: t(`categories.${selectedType}`).toLowerCase() })}
        </Text>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills options={BASE_PROJECT_TYPES} selected={selectedType} onSelect={setSelectedType} />

        <Select
          modal={false}
          value={String(releaseCount)}
          items={releaseOptions}
          onValueChange={(value) => {
            if (value) {
              setReleaseCount(Number(value));
            }
          }}
        >
          <SelectTrigger
            aria-label={t('insights.versionSupport.releases')}
            label={t('insights.versionSupport.releases')}
            className="w-full sm:w-56"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {releaseOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {versionSupport.isLoading && versionSupport.items.length === 0
          ? Array.from({ length: CARD_COUNT }).map((_, idx) => (
              <InsightCard key={idx} label="" value="" sublabel="" isLoading />
            ))
          : versionSupport.items.slice(0, CARD_COUNT).map((item, idx) => {
              const isLatest = idx === 0;
              const releasedTime = formatRelativeTime(item.release.date, nowMs);
              const countsLabel =
                item.supportedCount !== null && item.totalCount !== null ? (
                  <>
                    <NumberTooltip value={item.supportedCount} /> / <NumberTooltip value={item.totalCount} />
                  </>
                ) : undefined;

              return (
                <InsightCard
                  key={item.release.series}
                  label={item.release.series}
                  badge={isLatest ? t('label.latest') : undefined}
                  value={formatPercent(item.percent)}
                  sublabel={t('label.released', { time: releasedTime })}
                  meta={countsLabel}
                  highlight={isLatest}
                  isLoading={item.isLoading}
                />
              );
            })}
      </dl>

      <div className="space-y-3 rounded-lg border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-lg font-medium text-foreground">{t('insights.versionSupport.chartHeading')}</div>
            <Text variant="small" muted className="block text-sm">
              {t('insights.versionSupport.chartNote', { type: t(`categories.${selectedType}`).toLowerCase() })}
            </Text>
          </div>
          <ExportCsvButton
            disabled={versionSupport.isLoading && chartData.length === 0}
            config={
              {
                filename: `version-support-${selectedType}-${releaseCount}.csv`,
                headers: ['series', 'supported_projects', 'total_projects', 'support_percent'],
                rows: chartData.map((item) => [
                  item.series,
                  item.supportedCount ?? '',
                  item.totalCount ?? '',
                  Number(item.percent.toFixed(2)),
                ]),
              } satisfies CsvExportConfig
            }
          />
        </div>
        <VersionSupportChart
          data={chartData}
          expectedCount={releaseCount}
          isLoading={versionSupport.isLoading && chartData.length === 0}
        />
      </div>
    </section>
  );
}
