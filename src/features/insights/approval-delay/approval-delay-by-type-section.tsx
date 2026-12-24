'use client';

import { useState } from 'react';

import { ChartPanel } from '@/components/charts/chart-panel';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInsightsApprovalDelayByType } from '@/hooks/modrinth/usePublicationTimes';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import { formatDurationMs } from '@/lib/format';

import { PROJECT_TYPE_COLORS } from '../project-type-colors';
import {
  APPROVAL_DELAY_SAMPLE_SIZES,
  APPROVAL_WINDOW_OPTIONS,
  type ApprovalWindow,
} from '../publication-times/constants';

import { ApprovalDelayChart, type ApprovalDelayDatum } from './approval-delay-chart';

export function ApprovalDelayByTypeSection() {
  const { t } = useT();
  const [sampleSize, setSampleSize] = useState<number>(500);
  const [windowDays, setWindowDays] = useState<ApprovalWindow>('all');
  const tracker = useInsightsApprovalDelayByType(sampleSize, windowDays);
  const sampleOptions = APPROVAL_DELAY_SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('label.newestCount', { count: value }),
  }));
  const windowOptions = APPROVAL_WINDOW_OPTIONS.map((value) => ({
    value: String(value),
    label: value === 'all' ? t('insights.approvalTrends.range.all') : t(`insights.approvalTrends.range.${value}d`),
  }));

  const chartData: ApprovalDelayDatum[] = tracker.items
    .filter((item): item is typeof item & { medianMs: number } => item.medianMs !== null && item.sampleSize > 0)
    .sort((a, b) => b.medianMs - a.medianMs)
    .map((item) => ({
      type: item.type,
      label: t(`categories.${item.type}`),
      medianMs: item.medianMs,
      p90Ms: item.p90Ms,
      sampleSize: item.sampleSize,
      requestedSampleSize: item.requestedSampleSize,
      summary: formatDurationMs(item.medianMs, true),
      fill: PROJECT_TYPE_COLORS[item.type],
    }));

  const exportCsv: CsvExportConfig = {
    filename: `approval-delay-by-type-${sampleSize}-${windowDays === 'all' ? 'all' : `${windowDays}d`}.csv`,
    headers: ['project_type', 'median_delay_ms', 'median_delay', 'p90_delay_ms', 'p90_delay', 'measured', 'requested'],
    rows: chartData.map((item) => [
      item.type,
      Math.round(item.medianMs),
      item.summary,
      item.p90Ms !== null ? Math.round(item.p90Ms) : '',
      item.p90Ms !== null ? formatDurationMs(item.p90Ms, true) : '',
      item.sampleSize,
      item.requestedSampleSize,
    ]),
  };

  return (
    <section id="approval-delay" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl space-y-1">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.approvalDelay.heading')}
          </Heading>
          <Text variant="small" muted className="block text-sm leading-relaxed">
            {t('insights.approvalDelay.description')}
            <br />
            {t('insights.approvalDelay.disclaimer')}
          </Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            modal={false}
            value={String(windowDays)}
            items={windowOptions}
            onValueChange={(value) => {
              if (value) {
                setWindowDays(value === 'all' ? 'all' : (Number(value) as ApprovalWindow));
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.approvalWindow')} label={t('label.window')} className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {windowOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            modal={false}
            value={String(sampleSize)}
            items={sampleOptions}
            onValueChange={(value) => {
              if (value) {
                setSampleSize(Number(value));
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.sampleSize')} label={t('label.sample')} className="w-full sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start" alignItemWithTrigger={false}>
              {sampleOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {tracker.error ? (
        <Text variant="small" className="text-destructive">
          {t('insights.approvalDelay.error', { message: tracker.error.message })}
        </Text>
      ) : (
        <ChartPanel isLoading={tracker.isLoading} skeletonClassName="h-[264px] w-full rounded-md" exportCsv={exportCsv}>
          {chartData.length === 0 ? (
            <Text variant="small" muted className="text-sm">
              {t('insights.approvalDelay.empty')}
            </Text>
          ) : (
            <ApprovalDelayChart data={chartData} />
          )}
        </ChartPanel>
      )}
    </section>
  );
}
