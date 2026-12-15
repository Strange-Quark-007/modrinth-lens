import { cn } from 'cn';

import { getPlatformColor, getPlatformLabel, PlatformIcon } from '@/components/icons/platform-icons';
import { Badge } from '@/components/ui/badge';

const PLATFORM_BADGE_CLASS = 'h-6 rounded-full px-2.5 text-xs';

type BadgeSurface = 'card' | 'secondary';

function getSurfaceClass(surface: BadgeSurface): string {
  return surface === 'card' ? 'bg-card' : 'bg-secondary';
}

interface ProjectTypeBadgeProps {
  type: string;
  surface?: BadgeSurface;
}

export function ProjectTypeBadge({ type, surface = 'secondary' }: ProjectTypeBadgeProps) {
  return (
    <Badge variant="outline" className={cn(PLATFORM_BADGE_CLASS, 'border-border', getSurfaceClass(surface))}>
      {getPlatformLabel(type)}
    </Badge>
  );
}

interface LoaderBadgeProps {
  tag: string;
  surface?: BadgeSurface;
}

export function LoaderBadge({ tag, surface = 'secondary' }: LoaderBadgeProps) {
  const color = getPlatformColor(tag);

  return (
    <Badge
      variant="outline"
      style={color ? { color } : undefined}
      className={cn(PLATFORM_BADGE_CLASS, 'gap-1.5', getSurfaceClass(surface), '[&>svg]:size-4!')}
    >
      <PlatformIcon tag={tag} className="size-4 shrink-0" />
      {getPlatformLabel(tag)}
    </Badge>
  );
}
