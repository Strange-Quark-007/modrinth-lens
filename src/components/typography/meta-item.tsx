import { cn } from 'cn';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Text } from './text';

type MetaItemSize = 'sm' | 'md';

interface MetaItemProps {
  icon: LucideIcon;
  title?: string;
  size?: MetaItemSize;
  className?: string;
  children: ReactNode;
}

const META_ITEM_TEXT_CLASS: Record<MetaItemSize, string> = {
  sm: 'text-xs leading-4',
  md: 'text-sm leading-4',
};

export function MetaItem({ icon: Icon, title, size = 'sm', className, children }: MetaItemProps) {
  return (
    <span title={title} className={cn('inline-flex items-center gap-1.5', className)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <Text variant="inherit" className={META_ITEM_TEXT_CLASS[size]}>
        {children}
      </Text>
    </span>
  );
}
