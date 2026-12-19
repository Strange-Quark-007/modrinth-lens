'use client';

import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { useT } from '@/i18n/utils';

import { ActivitySection } from './activity-section';
import { ApprovalDelayByTypeSection } from './approval-delay/approval-delay-by-type-section';
import { ApprovalTrendsSection } from './approval-trends/approval-trends-section';
import { CreationTrendSection } from './creation-trend-section';
import { CreationVsApprovalSection } from './creation-vs-approval/creation-vs-approval-section';
import { DownloadTiersSection } from './download-tiers/download-tiers-section';
import { LoaderCombinationsSection } from './loader-combinations-section';
import { LoaderTrendsSection } from './loader-trends-section';
import { LoadersSection } from './loaders-section';
import { ProjectTypesSection } from './project-types-section';
import { PublicationTimesSection } from './publication-times/publication-times-section';
import { VersionSupportSection } from './version-support-section';

export function InsightsPage() {
  const { t } = useT();

  const sections = [
    { id: 'project-types', label: t('insights.composition.heading') },
    { id: 'loaders', label: t('insights.loaders.heading') },
    { id: 'loader-trends', label: t('insights.loaderTrends.heading') },
    { id: 'loader-combinations', label: t('insights.loaderTrends.combination.heading') },
    { id: 'download-tiers', label: t('insights.downloadTiers.heading') },
    { id: 'version-support', label: t('stats.versionSupport.heading') },
    { id: 'creation-trend', label: t('insights.creation.heading') },
    { id: 'activity', label: t('insights.activity.heading') },
    { id: 'approval-delay', label: t('insights.approvalDelay.heading') },
    { id: 'publication-times', label: t('insights.publication.heading') },
    { id: 'approval-trends', label: t('insights.approvalTrends.heading') },
    { id: 'creation-vs-approval', label: t('insights.creationVsApproval.heading') },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-border pb-6">
        <div className="space-y-2">
          <Heading level={1} className="text-3xl font-semibold tracking-tight">
            {t('insights.title')}
          </Heading>
          <Paragraph className="text-base text-muted-foreground">{t('insights.description')}</Paragraph>
        </div>
        <nav aria-label={t('insights.title')} className="flex flex-wrap items-center gap-1.5">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
                window.history.replaceState(null, '', `#${section.id}`);
              }}
              className="inline-flex h-7 items-center rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground shadow-2xs transition-colors hover:bg-muted hover:text-foreground"
            >
              {section.label}
            </a>
          ))}
        </nav>
      </header>
      <ProjectTypesSection />
      <LoadersSection />
      <LoaderTrendsSection />
      <LoaderCombinationsSection />
      <DownloadTiersSection />
      <VersionSupportSection />
      <CreationTrendSection />
      <ActivitySection />
      <ApprovalDelayByTypeSection />
      <PublicationTimesSection />
      <ApprovalTrendsSection />
      <CreationVsApprovalSection />
    </div>
  );
}
