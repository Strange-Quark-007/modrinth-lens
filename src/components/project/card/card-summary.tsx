'use client';

import { Box } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import {
  getPlatformColor,
  getPlatformLabel,
  isKnownPlatformTag,
  PlatformIcon,
} from '@/components/icons/platform-icons';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/utils';
import type { Project } from '@/types/modrinth';

interface CardSummaryProps {
  modrinthUrl: string;
  iconUrl?: string | null;
  title: string;
  description: string;
  author?: string;
  showAuthor: boolean;
  projectTypes: string[];
  status?: Project['status'];
  loaders: string[];
}

export function CardSummary({
  modrinthUrl,
  iconUrl,
  title,
  description,
  author,
  showAuthor,
  projectTypes,
  status,
  loaders,
}: CardSummaryProps) {
  const { t, richT } = useT();
  const uniqueLoaders = Array.from(new Set(loaders.filter(isKnownPlatformTag)));
  const visibleLoaders = uniqueLoaders.slice(0, 4);
  const hiddenLoaders = uniqueLoaders.slice(4);
  const extraLoaderCount = hiddenLoaders.length;

  return (
    <div className="flex min-w-0 items-start gap-3.5">
      <a
        href={modrinthUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('label.openOnModrinth', { title })}
        className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted shadow-sm"
      >
        {iconUrl ? (
          <Image
            src={iconUrl}
            alt=""
            width={64}
            height={64}
            className="max-h-full max-w-full object-contain drop-shadow-xs"
          />
        ) : (
          <Box className="size-7 text-muted-foreground/50" aria-hidden="true" />
        )}
      </a>

      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <a
            href={modrinthUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-base font-semibold text-foreground hover:underline"
          >
            <Text as="span" variant="inherit">
              {title}
            </Text>
          </a>
          {showAuthor && author && (
            <Text as="span" variant="inherit" className="text-xs text-muted-foreground">
              {richT('explorer.row.byAuthor', {
                author,
                link: (chunk) => (
                  <Link
                    href={`/user/${encodeURIComponent(author)}`}
                    className="transition-colors hover:text-foreground hover:underline"
                  >
                    {chunk}
                  </Link>
                ),
              })}
            </Text>
          )}
        </div>

        <Text variant="small" muted className="line-clamp-2 block text-xs leading-relaxed">
          {description}
        </Text>

        <div className="flex flex-wrap items-center gap-1.5">
          {projectTypes.map((type) => (
            <Badge key={type} variant="outline" className="h-6 border-border bg-secondary px-2.5 text-xs">
              <Text as="span" variant="inherit">
                {getPlatformLabel(type)}
              </Text>
            </Badge>
          ))}
          {status && status !== 'approved' && (
            <Badge variant="outline" className="h-6 bg-secondary px-2.5 text-xs">
              <Text as="span" variant="inherit">
                {getPlatformLabel(status)}
              </Text>
            </Badge>
          )}
          {visibleLoaders.map((tag) => {
            const color = getPlatformColor(tag);
            return (
              <Badge
                key={tag}
                variant="outline"
                style={color ? { color } : undefined}
                className="h-6 gap-1.5 bg-secondary px-2.5 text-xs [&>svg]:size-4!"
              >
                <PlatformIcon tag={tag} className="size-4 shrink-0" />
                <Text as="span" variant="inherit">
                  {getPlatformLabel(tag)}
                </Text>
              </Badge>
            );
          })}
          {extraLoaderCount > 0 && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Badge variant="outline" className="h-6 bg-secondary px-2 text-xs text-muted-foreground">
                    <Text as="span" variant="inherit">
                      +{extraLoaderCount}
                    </Text>
                  </Badge>
                }
              />
              <TooltipContent>
                <Text as="span" variant="inherit">
                  {hiddenLoaders.map(getPlatformLabel).join(', ')}
                </Text>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
}
