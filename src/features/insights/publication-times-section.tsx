'use client';

import { cn } from 'cn';
import { useState } from 'react';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { BASE_PROJECT_TYPES, type ProjectTypeFilter } from '@/hooks/modrinth/client';
import { useModrinthPublicationTracker } from '@/hooks/modrinth/useLifecycle';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';

const TYPE_OPTIONS: ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];
const SAMPLE_SIZES = [50, 100] as const;

const BUCKET_META = [
  { key: 'under1d', color: 'bg-emerald-500', labelKey: 'insights.publication.bucket.under1d' },
  { key: 'oneTo7d', color: 'bg-sky-500', labelKey: 'insights.publication.bucket.oneTo7d' },
  { key: 'sevenTo30d', color: 'bg-amber-500', labelKey: 'insights.publication.bucket.sevenTo30d' },
  { key: 'over30d', color: 'bg-rose-500', labelKey: 'insights.publication.bucket.over30d' },
] as const;

export function PublicationTimesSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<ProjectTypeFilter>('all');
  const [sampleSize, setSampleSize] = useState<number>(50);

  const tracker = useModrinthPublicationTracker(sampleSize, selectedType);
  const sampleOptions = SAMPLE_SIZES.map((value) => ({
    value: String(value),
    label: t('insights.publication.sampleOption', { count: value }),
  }));

  const rangeValue =
    tracker.minMs !== null && tracker.maxMs !== null
      ? `${formatDurationMs(tracker.minMs)} – ${formatDurationMs(tracker.maxMs)}`
      : '—';

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading level={2} className="border-b-0 pb-0 text-2xl font-semibold">
          {t('insights.publication.heading')}
        </Heading>
        <Text variant="small" muted className="text-sm">
          {t('insights.publication.subtitle', { count: sampleSize })}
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
                onClick={() => setSelectedType(type)}
                className="rounded-full px-3"
              >
                <Text as="span" variant="inherit">
                  {t(`categories.${type}`)}
                </Text>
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
            }
          }}
        >
          <SelectTrigger aria-label={t('insights.publication.sampleAria')} className="w-full sm:w-44">
            <Text as="span" variant="inherit" className="text-muted-foreground">
              {t('insights.publication.samplePrefix')}
            </Text>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false}>
            {sampleOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <Text as="span" variant="inherit">
                  {option.label}
                </Text>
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
          <dl className="grid gap-3 sm:grid-cols-3">
            <InsightCard
              label={t('stats.median.label')}
              value={formatDurationMs(tracker.medianMs)}
              sublabel={t('insights.publication.measured', { count: tracker.sampleSize, total: sampleSize })}
              isLoading={tracker.isLoading}
            />
            <InsightCard
              label={t('insights.publication.p90Label')}
              value={formatDurationMs(tracker.p90Ms)}
              sublabel={t('insights.publication.p90Sublabel')}
              isLoading={tracker.isLoading}
            />
            <InsightCard
              label={t('insights.publication.rangeLabel')}
              value={rangeValue}
              sublabel={t('insights.publication.rangeSublabel')}
              isLoading={tracker.isLoading}
            />
          </dl>

          <div className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <Text as="span" variant="inherit" className="text-sm font-medium text-foreground">
                {t('insights.publication.distributionHeading')}
              </Text>
              <Text variant="small" muted className="font-mono text-xs">
                {t('insights.publication.measured', { count: tracker.sampleSize, total: sampleSize })}
              </Text>
            </div>

            {tracker.isLoading ? (
              <>
                <Skeleton className="h-2.5 w-full rounded-full" />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {BUCKET_META.map(({ key }) => (
                    <Skeleton key={key} className="h-4 w-20" />
                  ))}
                </div>
              </>
            ) : tracker.sampleSize === 0 ? (
              <Text variant="small" muted className="text-xs">
                {t('insights.publication.empty')}
              </Text>
            ) : (
              <>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  {BUCKET_META.map(({ key, color, labelKey }) => {
                    const count = tracker.buckets[key];
                    const share = (count / tracker.sampleSize) * 100;
                    if (count === 0) {
                      return null;
                    }
                    return (
                      <div
                        key={key}
                        style={{ width: `${Math.max(share, 1)}%` }}
                        title={`${t(labelKey)}: ${count} (${share.toFixed(0)}%)`}
                        className={cn('h-full transition-all', color)}
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  {BUCKET_META.map(({ key, color, labelKey }) => {
                    const count = tracker.buckets[key];
                    const share = (count / tracker.sampleSize) * 100;
                    return (
                      <span key={key} className="inline-flex items-baseline gap-1.5 leading-none">
                        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', color)} />
                        <Text as="span" variant="inherit" className="text-muted-foreground">
                          {t(labelKey)}
                        </Text>
                        <Text as="span" variant="inherit" className="font-mono tabular-nums text-foreground">
                          {count} ({share.toFixed(0)}%)
                        </Text>
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
