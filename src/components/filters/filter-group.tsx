'use client';

import type { ReactNode } from 'react';

import { Separator } from '@/components/ui/separator';

interface FilterGroupProps {
  label: string;
  children: ReactNode;
}

/** Labeled section divider for explorer filter groups. */
export function FilterGroup({ label, children }: FilterGroupProps) {
  return (
    <section className="space-y-2" aria-label={label}>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
        <Separator className="flex-1" />
      </div>
      {children}
    </section>
  );
}
