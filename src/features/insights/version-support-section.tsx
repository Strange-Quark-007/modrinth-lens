'use client';

import { useState } from 'react';

import { InsightCard } from '@/components/insights/insight-card';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { useModrinthRecentVersionSupport } from '@/hooks/modrinth/useVersionSupport';
import { useNowMs } from '@/hooks/useNowMs';
import { useT } from '@/i18n/utils';
import { formatRelativeTime } from '@/lib/format';
import type { BaseProjectType } from '@/types/types';

export function VersionSupportSection() {
  const { t } = useT();
  const [selectedType, setSelectedType] = useState<BaseProjectType>('mod');
  const versionSupport = useModrinthRecentVersionSupport(selectedType, 4);
  const nowMs = useNowMs();

  if (!versionSupport.isLoading && !versionSupport.isAvailable) {
    return null;
  }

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

      <div className="flex flex-wrap items-center gap-1.5">
        {BASE_PROJECT_TYPES.map((type) => {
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

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {versionSupport.isLoading && versionSupport.items.length === 0
          ? Array.from({ length: 4 }).map((_, idx) => <InsightCard key={idx} label="" value="" sublabel="" isLoading />)
          : versionSupport.items.map((item, idx) => {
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
                  badge={isLatest ? t('stats.versionSupport.latestBadge') : undefined}
                  value={item.percent !== null ? `${item.percent.toFixed(0)}%` : '—'}
                  sublabel={t('stats.versionSupport.released', { time: releasedTime })}
                  meta={countsLabel}
                  highlight={isLatest}
                  isLoading={item.isLoading}
                />
              );
            })}
      </dl>
    </section>
  );
}
