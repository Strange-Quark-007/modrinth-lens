'use client';

import { cn } from 'cn';
import { ArrowUpRight, Box, Calendar, Download, Heart, User as UserIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import {
  getPlatformColor,
  getPlatformLabel,
  isKnownPlatformTag,
  PlatformIcon,
} from '@/components/icons/platform-icons';
import { Heading } from '@/components/typography/heading';
import { NumberTooltip } from '@/components/typography/number-tooltip';
import { Paragraph } from '@/components/typography/paragraph';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MODRINTH_URL } from '@/constants/constants';
import { useModrinthLoaderTags } from '@/hooks/modrinth/useProjectCounts';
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
  const loaderTags = useModrinthLoaderTags();
  const projectType = project?.project_type ?? 'mod';
  const modrinthUrl = `${MODRINTH_URL}/${projectType}/${encodeURIComponent(project?.slug ?? slug)}`;
  const owner = members?.find((m) => m.role.toLowerCase() === 'owner') ?? members?.[0];
  const loaders = Array.from(new Set((project?.loaders ?? []).filter(isKnownPlatformTag))).slice(0, 6);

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
              <Skeleton className="h-4 w-64" />
            </>
          ) : (
            <>
              <Heading level={1} className="text-2xl font-semibold">
                {project?.title || slug}
              </Heading>
              {project?.description && (
                <Paragraph className="max-w-2xl text-sm text-muted-foreground">{project.description}</Paragraph>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {project &&
                  getProjectTypeTags(project, loaderTags.data ?? undefined).map((type) => (
                    <Badge key={type} variant="outline" className="h-6 border-border bg-secondary px-2.5 text-xs">
                      {getPlatformLabel(type)}
                    </Badge>
                  ))}
                {loaders.map((tag) => {
                  const color = getPlatformColor(tag);
                  return (
                    <Badge
                      key={tag}
                      variant="outline"
                      style={color ? { color } : undefined}
                      className="h-6 gap-1.5 bg-secondary px-2.5 text-xs [&>svg]:size-4!"
                    >
                      <PlatformIcon tag={tag} className="size-4 shrink-0" />
                      {getPlatformLabel(tag)}
                    </Badge>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                {owner?.user.username && (
                  <Link
                    href={`/user/${encodeURIComponent(owner.user.username)}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground hover:underline"
                  >
                    <UserIcon className="size-3.5" aria-hidden="true" />
                    {owner.user.name || owner.user.username}
                  </Link>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Download className="size-3.5" aria-hidden="true" />
                  <NumberTooltip value={project?.downloads} />
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="size-3.5" aria-hidden="true" />
                  <NumberTooltip value={project?.followers} />
                </span>
                {project?.published && (
                  <span title={formatDate(project.published)} className="inline-flex items-center gap-1.5">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {t('project.meta.created', { time: formatMonthYear(project.published) })}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Button
        variant="outline"
        nativeButton={false}
        render={<a href={modrinthUrl} target="_blank" rel="noopener noreferrer" />}
      >
        {t('project.viewOnModrinth')}
        <ArrowUpRight className="size-4" />
      </Button>
    </section>
  );
}
