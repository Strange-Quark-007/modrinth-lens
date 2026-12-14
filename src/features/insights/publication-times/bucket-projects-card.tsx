'use client';

import { X } from 'lucide-react';
import Link from 'next/link';

import { getPlatformLabel } from '@/components/icons/platform-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/utils';
import { formatDurationMs } from '@/lib/format';
import type { PublicationTrackerItem } from '@/types/types';

export interface BucketProjectEntry {
  item: PublicationTrackerItem;
  delayMs: number;
}

interface BucketProjectsCardProps {
  label: string;
  color: string;
  entries: BucketProjectEntry[];
  onClose: () => void;
}

export function BucketProjectsCard({ label, color, entries, onClose }: BucketProjectsCardProps) {
  const { t } = useT();

  return (
    <div className="flex max-h-80 flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-xs lg:h-0 lg:min-h-full lg:max-h-none">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <span>{label}</span>
          <span className="font-mono text-xs text-muted-foreground">({entries.length})</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onClose}
          aria-label={t('insights.publication.bucketClose')}
        >
          <X className="size-3.5" />
        </Button>
      </div>

      <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto border-t border-border">
        {entries.map(({ item, delayMs }) => {
          const slug = encodeURIComponent(item.hit.slug || item.hit.project_id);
          return (
            <div key={item.hit.project_id} className="flex items-center justify-between gap-2 py-2.5 pr-1">
              <div className="flex min-w-0 items-center gap-2">
                <Link
                  href={`/project/${slug}`}
                  className="truncate text-sm font-medium text-foreground hover:underline"
                >
                  {item.hit.title}
                </Link>
                <Badge variant="outline" className="shrink-0 bg-card px-1.5 py-0 text-[11px]">
                  {getPlatformLabel(item.hit.project_type)}
                </Badge>
              </div>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {formatDurationMs(delayMs)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
