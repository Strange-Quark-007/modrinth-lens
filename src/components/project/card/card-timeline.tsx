'use client';

import { History } from 'lucide-react';
import { useState } from 'react';

import { ProjectTimelineModal } from '@/components/project/timeline-modal/project-timeline-modal';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import { getPositiveDiffMs } from '@/lib/utils';
import type { Project, Version } from '@/types/modrinth';

interface CardTimelineProps {
  project?: Project;
  earliestVersion?: Version;
  isBatchLoading: boolean;
  isEarliestVersionLoading: boolean;
}

const TIMELINE_ROOT_CLASS =
  'flex min-w-0 flex-col justify-center gap-1.5 border-t border-border pt-3 font-mono text-xs tabular-nums md:border-t-0 md:border-l md:pt-0 md:pl-5';

export function CardTimelineSkeleton() {
  return (
    <div className={TIMELINE_ROOT_CLASS}>
      <div className="space-y-1.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
    </div>
  );
}

export function CardTimeline({
  project,
  earliestVersion,
  isBatchLoading,
  isEarliestVersionLoading,
}: CardTimelineProps) {
  const { t } = useT();
  const [timelineOpen, setTimelineOpen] = useState(false);

  const isLoading = (isBatchLoading && !project) || isEarliestVersionLoading;
  const uploadDiffMs = project ? getPositiveDiffMs(earliestVersion?.date_published, project.approved) : null;
  const createdDiffMs = project ? getPositiveDiffMs(project.published, project.approved) : null;

  if (isLoading) {
    return <CardTimelineSkeleton />;
  }

  return (
    <div className={TIMELINE_ROOT_CLASS}>
      {project ? (
        <>
          {!project.approved ? (
            <Text variant="small" muted className="font-sans text-sm">
              {t('explorer.row.noApprovalRecorded')}
            </Text>
          ) : (
            <>
              <div
                title={t('explorer.row.uploadToApprovalTitle')}
                className="flex items-center justify-between gap-3 whitespace-nowrap text-foreground"
              >
                <Text variant="small" muted className="font-sans text-xs">
                  {t('label.uploadToApproval')}
                </Text>
                <Text variant="small" className="font-medium text-xs">
                  {uploadDiffMs !== null ? formatDurationMs(uploadDiffMs) : t('label.unavailable')}
                </Text>
              </div>

              <div
                title={t('explorer.row.createdToApprovalTitle')}
                className="flex items-center justify-between gap-3 whitespace-nowrap text-muted-foreground"
              >
                <Text variant="small" className="font-sans text-xs">
                  {t('label.createdToApproval')}
                </Text>
                <Text variant="small" className="font-medium text-xs">
                  {createdDiffMs !== null ? formatDurationMs(createdDiffMs) : t('label.unavailable')}
                </Text>
              </div>
            </>
          )}

          <div className="pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setTimelineOpen(true)}
              className="rounded-full px-2.5 font-mono"
            >
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              {t('label.timeline')}
            </Button>
            <ProjectTimelineModal project={project} open={timelineOpen} onOpenChange={setTimelineOpen} />
          </div>
        </>
      ) : (
        <Badge
          variant="outline"
          className="w-fit border-border bg-background font-mono text-[11px] text-muted-foreground"
        >
          {t('explorer.row.timelineUnavailable')}
        </Badge>
      )}
    </div>
  );
}
