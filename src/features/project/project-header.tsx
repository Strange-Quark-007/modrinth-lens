'use client';

import { cn } from 'cn';
import {
  ArrowUpRight,
  Box,
  Building2,
  Calendar,
  Check,
  Copy,
  Download,
  Heart,
  History,
  User as UserIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { isKnownPlatformTag } from '@/components/icons/platform-icons';
import { LoaderBadge, ProjectTypeBadge } from '@/components/project/platform-badges';
import { ProjectTimelineModal } from '@/components/project/timeline-modal/project-timeline-modal';
import { Heading } from '@/components/typography/heading';
import { MetaItem } from '@/components/typography/meta-item';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Paragraph } from '@/components/typography/paragraph';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MODRINTH_URL } from '@/constants/constants';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
import { useModrinthOrganization } from '@/hooks/modrinth/useProjects';
import { useT } from '@/i18n/utils';
import { formatDate, formatMonthYear } from '@/lib/format';
import { getProjectTypeTags } from '@/lib/project-types';
import type { Project, TeamMember } from '@/types/modrinth';

interface ProjectHeaderProps {
  slug: string;
  project?: Project | null;
  members?: TeamMember[] | null;
  isLoading: boolean;
}

const AVATAR_CLASS = 'size-20 rounded-lg';

export function ProjectHeader({ slug, project, members, isLoading }: ProjectHeaderProps) {
  const { t } = useT();
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const loaderTags = useModrinthLoaderTags();
  const organizationQuery = useModrinthOrganization(project?.organization ?? '', Boolean(project?.organization));
  const organizationName = organizationQuery.data?.name;
  const projectType = project?.project_type ?? 'mod';
  const modrinthUrl = `${MODRINTH_URL}/${projectType}/${encodeURIComponent(project?.slug ?? slug)}`;
  const owner = members?.find((m) => m.role.toLowerCase() === 'owner') ?? members?.[0];
  const loaders = Array.from(new Set((project?.loaders ?? []).filter(isKnownPlatformTag))).slice(0, 6);

  async function handleCopyId() {
    if (!project?.id) {
      return;
    }

    try {
      await navigator.clipboard.writeText(project.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {}
  }

  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'flex shrink-0 items-center justify-center overflow-hidden border border-border bg-muted shadow-xs',
            AVATAR_CLASS
          )}
        >
          {isLoading ? (
            <Skeleton className={AVATAR_CLASS} />
          ) : project?.icon_url ? (
            <Image src={project.icon_url} alt="" width={80} height={80} className="size-20 object-contain" />
          ) : (
            <Box className="size-8 text-muted-foreground" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-2">
          {isLoading ? (
            <>
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-80" />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <Heading level={1} className="text-2xl font-semibold">
                  {project?.title || slug}
                </Heading>
                {project?.id && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t('label.copyProjectId')}
                          onClick={handleCopyId}
                        >
                          {copiedId ? (
                            <Check className="size-4" aria-hidden="true" />
                          ) : (
                            <Copy className="size-4" aria-hidden="true" />
                          )}
                        </Button>
                      }
                    />
                    <TooltipContent>{copiedId ? t('label.copied') : t('label.copyProjectId')}</TooltipContent>
                  </Tooltip>
                )}
              </div>
              {project?.description && (
                <Paragraph className="max-w-2xl text-sm text-muted-foreground">{project.description}</Paragraph>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {project &&
                  getProjectTypeTags(project, loaderTags.data ?? undefined).map((type) => (
                    <ProjectTypeBadge key={type} type={type} surface="card" />
                  ))}
                {loaders.map((tag) => (
                  <LoaderBadge key={tag} tag={tag} surface="card" />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-sm text-muted-foreground">
                {organizationName ? (
                  <MetaItem icon={Building2} size="md">
                    {organizationName}
                  </MetaItem>
                ) : project?.organization && organizationQuery.isLoading ? (
                  <Skeleton className="h-4 w-24" />
                ) : (
                  owner?.user.username && (
                    <MetaItem icon={UserIcon} size="md">
                      <Link
                        href={`/user/${encodeURIComponent(owner.user.username)}`}
                        className="transition-colors hover:text-foreground hover:underline"
                      >
                        {owner.user.name || owner.user.username}
                      </Link>
                    </MetaItem>
                  )
                )}
                <MetaItem icon={Download} size="md">
                  <NumberTooltip value={project?.downloads} />
                </MetaItem>
                <MetaItem icon={Heart} size="md">
                  <NumberTooltip value={project?.followers} />
                </MetaItem>
                {project?.published && (
                  <MetaItem icon={Calendar} size="md" title={formatDate(project.published)}>
                    {t('project.meta.created', { time: formatMonthYear(project.published) })}
                  </MetaItem>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        <Button
          variant="outline"
          nativeButton={false}
          render={<a href={modrinthUrl} target="_blank" rel="noopener noreferrer" />}
        >
          {t('label.viewOnModrinth')}
          <ArrowUpRight className="size-4" />
        </Button>

        <Button type="button" size="lg" disabled={!project} onClick={() => setTimelineOpen(true)}>
          <History className="size-4" aria-hidden="true" />
          {t('project.timelineCta')}
        </Button>
      </div>

      {project ? <ProjectTimelineModal project={project} open={timelineOpen} onOpenChange={setTimelineOpen} /> : null}
    </section>
  );
}
