'use client';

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
      <div className="min-w-0 rounded-lg border border-violet-500/45 bg-violet-500/12 p-3 dark:bg-violet-500/15">
        <div className="text-sm font-medium text-violet-700 dark:text-violet-300">
          {t('timeline.metric.emptyDraft')}
        </div>
        <div className="mt-1.5 font-mono text-lg font-semibold whitespace-nowrap tabular-nums text-foreground">
          {formatDurationMs(emptyDraftMs)}
        </div>
      </div>

      <div className="min-w-0 rounded-lg border border-green-500/60 bg-green-500/15 p-3 dark:border-green-400/50 dark:bg-green-500/18">
        <div className="text-sm font-semibold text-green-700 dark:text-green-300">
          {t('timeline.metric.uploadToApproval')}
        </div>
        <div className="mt-1.5 font-mono text-lg font-bold whitespace-nowrap tabular-nums text-foreground">
          {formatDurationMs(uploadToApprovalMs)}
        </div>
      </div>

      <div className="min-w-0 rounded-lg border border-border bg-secondary p-3">
        <div className="text-sm font-medium text-muted-foreground">{t('timeline.metric.totalAge')}</div>
        <div className="mt-1.5 font-mono text-lg font-semibold whitespace-nowrap tabular-nums text-foreground">
          {formatDurationMs(totalAgeMs)}
        </div>
      </div>
    </div>
  );
}
