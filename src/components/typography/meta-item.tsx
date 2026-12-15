import { cn } from 'cn';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Text } from './text';

interface MetaItemProps {
  icon: LucideIcon;
  title?: string;
  className?: string;
  children: ReactNode;
}

export function MetaItem({ icon: Icon, title, className, children }: MetaItemProps) {
  return (
    <span title={title} className={cn('inline-flex items-center gap-1.5', className)}>
      <Icon className="size-4" aria-hidden="true" />
      <Text variant="small" className="text-xs leading-4">
        {children}
      </Text>
    </span>
  );
}
