'use client';

import { useCallback, useMemo, useState } from 'react';

import { CategoryPills } from '@/components/filters/category-pills';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PROJECT_TYPE_FILTERS } from '@/hooks/modrinth/client';
import { getDelayBucketKey, useModrinthPublicationTracker } from '@/hooks/modrinth/usePublicationTimes';
import { useT } from '@/i18n/utils';
import type { ProjectTypeFilter, PublicationDelayBuckets } from '@/types/types';

import { type BucketProjectEntry, BucketProjectsCard } from './bucket-projects-card';
import { BUCKET_META, PUBLICATION_SAMPLE_SIZES } from './constants';
import { type BucketTypeCounts, PublicationDistributionChart } from './publication-distribution-chart';
import { PublicationSummaryCards } from './publication-summary-cards';

export function PublicationTimesSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [sampleSize, setSampleSize] = useState<number>(50);
  const [selectedBucket, setSelectedBucket] = useState<keyof PublicationDelayBuckets | null>(null);

  const tracker = useModrinthPublicationTracker(sampleSize, selectedType);
  const sampleOptions = PUBLICATION_SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('label.newestCount', { count: value }),
  }));

  const typeLabel = selectedType === 'all' ? t('label.projects') : t(`categories.${selectedType}`).toLowerCase();

  const activeBuckets = tracker.buckets;
  const activeSampleSize = tracker.sampleSize;

  const bucketTypeCounts = useMemo<BucketTypeCounts>(() => {
    const counts = Object.fromEntries(BUCKET_META.map(({ key }) => [key, {}])) as BucketTypeCounts;

    for (const item of tracker.items) {
      const delayMs = item.approvalDelayMs;
      if (delayMs === null) {
        continue;
      }

      const bucket = getDelayBucketKey(delayMs);
      const projectTypes =
        selectedType === 'all'
          ? item.hit.all_project_types?.length
            ? item.hit.all_project_types
            : [item.hit.project_type]
          : [selectedType];

      for (const type of projectTypes) {
        counts[bucket][type] = (counts[bucket][type] ?? 0) + 1;
      }
    }

    return counts;
  }, [tracker.items, selectedType]);

  const selectedBucketMeta = selectedBucket ? BUCKET_META.find((b) => b.key === selectedBucket) : null;
  const selectedBucketEntries: BucketProjectEntry[] = selectedBucket
    ? tracker.items.flatMap((item) => {
        const delayMs = item.approvalDelayMs;
        return delayMs !== null && getDelayBucketKey(delayMs) === selectedBucket ? [{ item, delayMs }] : [];
      })
    : [];

  const handleSelectBucket = useCallback((key: keyof PublicationDelayBuckets) => {
    setSelectedBucket((prev) => (prev === key ? null : key));
  }, []);

  return (
    <section id="publication-times" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.publication.heading')}
        </Heading>
        <Text variant="small" muted className="text-sm">
          {t('insights.publication.subtitle', { count: sampleSize, type: typeLabel })}
        </Text>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryPills
          options={PROJECT_TYPE_FILTERS}
          selected={selectedType}
          onSelect={(type) => {
            setSelectedType(type);
            setSelectedBucket(null);
          }}
        />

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
          <SelectTrigger aria-label={t('aria.sampleSize')} label={t('label.sample')} className="w-full sm:w-64">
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
              onSelectBucket={handleSelectBucket}
              isLoading={tracker.isLoading}
            />

            {selectedBucket && selectedBucketMeta && (
              <BucketProjectsCard
                label={t(selectedBucketMeta.labelKey)}
                color={selectedBucketMeta.fill}
                entries={selectedBucketEntries}
                showType={selectedType === 'all'}
                onClose={() => setSelectedBucket(null)}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
