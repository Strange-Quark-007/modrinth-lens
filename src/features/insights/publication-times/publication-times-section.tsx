'use client';

import { useCallback, useState } from 'react';

import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getDelayBucketKey, useModrinthPublicationTracker } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';
import type { ProjectTypeFilter, PublicationDelayBuckets } from '@/types/types';

import { type BucketProjectEntry, BucketProjectsCard } from './bucket-projects-card';
import { BUCKET_META, type DistributionMetric, SAMPLE_SIZES, TYPE_OPTIONS } from './constants';
import { PublicationDistributionChart } from './publication-distribution-chart';
import { PublicationSummaryCards } from './publication-summary-cards';

export function PublicationTimesSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [sampleSize, setSampleSize] = useState<number>(50);
  const [distributionMetric, setDistributionMetric] = useState<DistributionMetric>('submission');
  const [selectedBucket, setSelectedBucket] = useState<keyof PublicationDelayBuckets | null>(null);

  const tracker = useModrinthPublicationTracker(sampleSize, selectedType);
  const sampleOptions = SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('insights.publication.sampleOption', { count: value }),
  }));

  const typeLabel =
    selectedType === 'all' ? t('insights.publication.typeAll') : t(`categories.${selectedType}`).toLowerCase();

  const activeBuckets = distributionMetric === 'upload' ? tracker.buckets : tracker.submissionBuckets;
  const activeSampleSize = distributionMetric === 'upload' ? tracker.sampleSize : tracker.submissionSampleSize;

  const selectedBucketMeta = selectedBucket ? BUCKET_META.find((b) => b.key === selectedBucket) : null;
  const selectedBucketEntries: BucketProjectEntry[] = selectedBucket
    ? tracker.items
        .flatMap((item) => {
          const delayMs = distributionMetric === 'upload' ? item.approvalDelayMs : item.submissionDelayMs;
          return delayMs !== null && getDelayBucketKey(delayMs) === selectedBucket ? [{ item, delayMs }] : [];
        })
        .sort((a, b) => b.delayMs - a.delayMs)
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
        <div className="flex flex-wrap items-center gap-1.5">
          {TYPE_OPTIONS.map((type) => {
            const isActive = selectedType === type;

            return (
              <Button
                key={type}
                type="button"
                variant={isActive ? 'default' : 'outline'}
                size="xs"
                onClick={() => {
                  setSelectedType(type);
                  setSelectedBucket(null);
                }}
                className="rounded-full px-3"
              >
                {t(`categories.${type}`)}
              </Button>
            );
          })}
        </div>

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
          <SelectTrigger aria-label={t('insights.publication.sampleAria')} className="w-full sm:w-44">
            <span className="text-muted-foreground">{t('insights.publication.samplePrefix')}</span>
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
            submissionMedianMs={tracker.submissionMedianMs}
            p90Ms={tracker.p90Ms}
            minMs={tracker.minMs}
            maxMs={tracker.maxMs}
            minItem={tracker.minItem}
            maxItem={tracker.maxItem}
            sampleSize={tracker.sampleSize}
            submissionSampleSize={tracker.submissionSampleSize}
            requestedSampleSize={sampleSize}
            isLoading={tracker.isLoading}
          />

          <div
            className={
              selectedBucket && selectedBucketMeta
                ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_450px] lg:items-stretch'
                : undefined
            }
          >
            <PublicationDistributionChart
              buckets={activeBuckets}
              activeSampleSize={activeSampleSize}
              requestedSampleSize={sampleSize}
              distributionMetric={distributionMetric}
              onMetricChange={(metric) => {
                setDistributionMetric(metric);
                setSelectedBucket(null);
              }}
              selectedBucket={selectedBucket}
              onSelectBucket={handleSelectBucket}
              isLoading={tracker.isLoading}
            />

            {selectedBucket && selectedBucketMeta && (
              <BucketProjectsCard
                label={t(selectedBucketMeta.labelKey)}
                color={selectedBucketMeta.fill}
                entries={selectedBucketEntries}
                onClose={() => setSelectedBucket(null)}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
