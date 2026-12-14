import { cn } from 'cn';

import { getPlatformColor, getPlatformLabel, PlatformIcon } from '@/components/icons/platform-icons';
import { Badge } from '@/components/ui/badge';

const PLATFORM_BADGE_CLASS = 'h-6 rounded-full px-2.5 text-xs';

interface ProjectTypeBadgeProps {
  type: string;
}

export function ProjectTypeBadge({ type }: ProjectTypeBadgeProps) {
  return (
    <Badge variant="outline" className={cn(PLATFORM_BADGE_CLASS, 'border-border bg-secondary')}>
      {getPlatformLabel(type)}
    </Badge>
  );
}

interface LoaderBadgeProps {
  tag: string;
}

export function LoaderBadge({ tag }: LoaderBadgeProps) {
  const color = getPlatformColor(tag);

  return (
    <Badge
      variant="outline"
      style={color ? { color } : undefined}
      className={cn(PLATFORM_BADGE_CLASS, 'gap-1.5 bg-secondary [&>svg]:size-4!')}
    >
      <PlatformIcon tag={tag} className="size-4 shrink-0" />
      {getPlatformLabel(tag)}
    </Badge>
  );
}
