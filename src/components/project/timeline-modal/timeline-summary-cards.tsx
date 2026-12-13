'use client';

import { Text } from '@/components/typography/text';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';

interface TimelineSummaryCardsProps {
  emptyDraftMs: number | null;
  uploadToApprovalMs: number | null;
  totalAgeMs: number | null;
}

export function TimelineSummaryCards({ emptyDraftMs, uploadToApprovalMs, totalAgeMs }: TimelineSummaryCardsProps) {
  const { t } = useT();

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-lg border border-violet-500/45 bg-violet-500/12 p-4 dark:bg-violet-500/15">
        <Text as="div" variant="inherit" className="text-xs font-medium text-violet-700 dark:text-violet-300">
          {t('timeline.metric.emptyDraft')}
        </Text>
        <Text
          as="div"
          variant="inherit"
          className="mt-1.5 font-mono text-xl font-semibold whitespace-nowrap tabular-nums text-foreground"
        >
          {formatDurationMs(emptyDraftMs)}
        </Text>
      </div>

      <div className="rounded-lg border border-green-500/60 bg-green-500/15 p-4 dark:border-green-400/50 dark:bg-green-500/18">
        <Text as="div" variant="inherit" className="text-xs font-semibold text-green-700 dark:text-green-300">
          {t('timeline.metric.uploadToApproval')}
        </Text>
        <Text
          as="div"
          variant="inherit"
          className="mt-1.5 font-mono text-xl font-bold whitespace-nowrap tabular-nums text-foreground"
        >
          {formatDurationMs(uploadToApprovalMs)}
        </Text>
      </div>

      <div className="rounded-lg border border-border bg-secondary p-4">
        <Text as="div" variant="inherit" className="text-xs font-medium text-muted-foreground">
          {t('timeline.metric.totalAge')}
        </Text>
        <Text
          as="div"
          variant="inherit"
          className="mt-1.5 font-mono text-xl font-semibold whitespace-nowrap tabular-nums text-foreground"
        >
          {formatDurationMs(totalAgeMs)}
        </Text>
      </div>
    </div>
  );
}
