'use client';

import { useCallback, useMemo, useState } from 'react';

import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BASE_PROJECT_TYPES, PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import { useInsightsPublicationBucket, useInsightsPublicationTimes } from '@/hooks/modrinth/useInsightsApi';
import { useT } from '@/i18n/utils';
import type { CsvExportConfig } from '@/lib/csv';
import type { ProjectTypeFilter, PublicationDelayBuckets } from '@/types/types';

import { type ChartViewMode, ChartViewToggle } from '../shared/bucket-type-matrix-table';

import { BucketProjectsCard } from './bucket-projects-card';
import { APPROVAL_WINDOW_OPTIONS, type ApprovalWindow, BUCKET_META, PUBLICATION_SAMPLE_SIZES } from './constants';
import { type BucketTypeCounts, PublicationDistributionChart } from './publication-distribution-chart';
import { PublicationSummaryCards } from './publication-summary-cards';

export function PublicationTimesSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [sampleSize, setSampleSize] = useState<number>(500);
  const [windowDays, setWindowDays] = useState<ApprovalWindow>('all');
  const [selectedBucket, setSelectedBucket] = useState<keyof PublicationDelayBuckets | null>(null);
  const [selectedCellType, setSelectedCellType] = useState<ProjectTypeFilter>('all');
  const [viewMode, setViewMode] = useState<ChartViewMode>('chart');
  const isTableMode = selectedType === 'all' && viewMode === 'table';

  const tracker = useInsightsPublicationTimes(sampleSize, selectedType, windowDays);
  const activeBucketType = isTableMode ? selectedCellType : selectedType;
  const bucketQuery = useInsightsPublicationBucket(sampleSize, activeBucketType, selectedBucket, windowDays);
  const sampleOptions = PUBLICATION_SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('label.newestCount', { count: value }),
  }));
  const windowOptions = APPROVAL_WINDOW_OPTIONS.map((value) => ({
    value: String(value),
    label: value === 'all' ? t('insights.approvalTrends.range.all') : t(`insights.approvalTrends.range.${value}d`),
  }));

  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();
  const windowLabel =
    windowDays === 'all' ? t('insights.approvalTrends.range.all') : t(`insights.approvalTrends.range.${windowDays}d`);

  const activeBuckets = tracker.buckets;
  const activeSampleSize = tracker.sampleSize;

  const bucketTypeCounts = useMemo<BucketTypeCounts>(() => {
    const counts = Object.fromEntries(BUCKET_META.map(({ key }) => [key, {}])) as BucketTypeCounts;
    for (const { key } of BUCKET_META) {
      counts[key] = tracker.bucketTypeCounts[key] ?? {};
    }
    return counts;
  }, [tracker.bucketTypeCounts]);

  const selectedBucketMeta = selectedBucket ? BUCKET_META.find((b) => b.key === selectedBucket) : null;
  const selectedBucketEntries = bucketQuery.entries;
  const selectedBucketTypeCounts = useMemo(
    () =>
      selectedBucket
        ? Object.entries(bucketTypeCounts[selectedBucket])
            .map(([type, count]) => ({ type, count }))
            .sort((a, b) => b.count - a.count)
        : [],
    [bucketTypeCounts, selectedBucket]
  );

  const handleSelectBucket = useCallback(
    (key: keyof PublicationDelayBuckets, cellType: ProjectTypeFilter = 'all') => {
      if (selectedBucket === key && selectedCellType === cellType) {
        setSelectedBucket(null);
        setSelectedCellType('all');
        return;
      }
      setSelectedBucket(key);
      setSelectedCellType(cellType);
    },
    [selectedBucket, selectedCellType]
  );

  const exportCsv = useMemo<CsvExportConfig>(() => {
    const windowSlug = windowDays === 'all' ? 'all' : `${windowDays}d`;
    const filename = `approval-time-distribution-${selectedType}-${sampleSize}-${windowSlug}.csv`;
    const headers =
      selectedType === 'all'
        ? ['bucket', 'projects', 'share_percent', ...BASE_PROJECT_TYPES]
        : ['bucket', 'projects', 'share_percent'];

    const rows = BUCKET_META.map(({ key, labelKey }) => {
      const count = activeBuckets[key];
      const share = activeSampleSize > 0 ? Math.round((count / activeSampleSize) * 100) : 0;
      const base = [t(labelKey), count, share];
      return selectedType === 'all'
        ? [...base, ...BASE_PROJECT_TYPES.map((type) => bucketTypeCounts[key][type] ?? 0)]
        : base;
    });

    return { filename, headers, rows };
  }, [activeBuckets, activeSampleSize, bucketTypeCounts, sampleSize, selectedType, t, windowDays]);

  return (
    <section id="publication-times" className="scroll-mt-20 space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
            {t('insights.publication.heading')}
          </Heading>
          <Text variant="small" muted className="text-sm">
            {t('insights.publication.subtitle', { count: sampleSize, type: typeLabel, window: windowLabel })}
          </Text>
        </div>
        <Text variant="small" muted className="block text-xs leading-relaxed">
          {t('insights.publication.windowSampleNote')}
        </Text>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills
          options={PROJECT_TYPE_FILTERS}
          selected={selectedType}
          onSelect={(type) => {
            setSelectedType(type);
            setSelectedBucket(null);
            setSelectedCellType('all');
            if (type !== 'all') {
              setViewMode('chart');
            }
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          {selectedType === 'all' && <ChartViewToggle value={viewMode} onChange={setViewMode} />}
          <Select
            modal={false}
            value={String(windowDays)}
            items={windowOptions}
            onValueChange={(value) => {
              if (value) {
                setWindowDays(value === 'all' ? 'all' : (Number(value) as ApprovalWindow));
                setSelectedBucket(null);
              }
            }}
          >
            <SelectTrigger aria-label={t('aria.approvalWindow')} label={t('label.window')} className="w-full sm:w-52">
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
                setSelectedBucket(null);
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
          {t('insights.publication.error', { message: tracker.error.message })}
        </Text>
      ) : (
        <>
          <PublicationSummaryCards
            medianMs={tracker.medianMs}
            p90Ms={tracker.p90Ms}
            minMs={tracker.minMs}
            maxMs={tracker.maxMs}
            minItem={tracker.minItem}
            maxItem={tracker.maxItem}
            sampleSize={tracker.sampleSize}
            requestedSampleSize={sampleSize}
            isLoading={tracker.isLoading}
          />

          <div
            className={
              selectedBucket && selectedBucketMeta
                ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_550px] lg:items-stretch'
                : undefined
            }
          >
            <PublicationDistributionChart
              buckets={activeBuckets}
              bucketTypeCounts={bucketTypeCounts}
              activeSampleSize={activeSampleSize}
              requestedSampleSize={sampleSize}
              selectedBucket={selectedBucket}
              selectedCellType={selectedCellType}
              onSelectBucket={handleSelectBucket}
              viewMode={isTableMode ? 'table' : 'chart'}
              exportCsv={exportCsv}
              isLoading={tracker.isLoading}
            />

            {selectedBucket && selectedBucketMeta && (
              <BucketProjectsCard
                label={
                  activeBucketType === 'all'
                    ? t(selectedBucketMeta.labelKey)
                    : `${t(selectedBucketMeta.labelKey)} · ${t(`categories.${activeBucketType}`)}`
                }
                color={selectedBucketMeta.fill}
                totalCount={
                  activeBucketType === 'all'
                    ? activeBuckets[selectedBucket]
                    : (bucketTypeCounts[selectedBucket][activeBucketType] ?? activeBuckets[selectedBucket])
                }
                sharePercent={
                  activeSampleSize > 0 ? Math.round((activeBuckets[selectedBucket] / activeSampleSize) * 100) : 0
                }
                typeCounts={selectedBucketTypeCounts}
                entries={selectedBucketEntries}
                showType={activeBucketType === 'all'}
                onClose={() => {
                  setSelectedBucket(null);
                  setSelectedCellType('all');
                }}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
