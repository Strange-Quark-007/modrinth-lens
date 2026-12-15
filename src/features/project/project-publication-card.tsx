import { InsightCard } from '@/components/insights/insight-card';
import type { ProjectTimeline } from '@/components/project/timeline-modal/timeline-calculations';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';

interface ProjectPublicationCardProps {
  timeline: ProjectTimeline | null;
  isLoading: boolean;
}

export function ProjectPublicationCard({ timeline, isLoading }: ProjectPublicationCardProps) {
  const { t } = useT();

  const uploadToApprovalMs = timeline?.uploadToApprovalMs ?? null;

  return (
    <InsightCard
      label={t('label.uploadToApproval')}
      value={uploadToApprovalMs !== null ? formatDurationMs(uploadToApprovalMs, true) : t('label.unavailable')}
      sublabel={
        timeline && uploadToApprovalMs === null
          ? t('project.publication.noApproval')
          : t('project.publication.sublabel')
      }
      isLoading={isLoading}
    />
  );
}
