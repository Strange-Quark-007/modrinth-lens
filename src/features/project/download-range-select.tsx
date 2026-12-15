'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useT } from '@/i18n/utils';

import { type DownloadRange, getDownloadRangeSpec } from './download-rank-range';

interface DownloadRangeSelectProps {
  value: DownloadRange;
  options: DownloadRange[];
  onChange: (value: DownloadRange) => void;
  label: string;
  ariaLabel: string;
}

export function DownloadRangeSelect({ value, options, onChange, label, ariaLabel }: DownloadRangeSelectProps) {
  const { t } = useT();

  if (options.length <= 1) {
    return null;
  }

  const items = options.map((option) => {
    const spec = getDownloadRangeSpec(option);
    return {
      value: option,
      label:
        spec.mode === 'all'
          ? t('project.downloadRange.all')
          : t(spec.mode === 'top' ? 'project.downloadRange.top' : 'project.downloadRange.latest', {
              count: spec.count,
            }),
    };
  });

  return (
    <Select
      modal={false}
      value={value}
      items={items}
      onValueChange={(next) => {
        if (next) {
          onChange(next as DownloadRange);
        }
      }}
    >
      <SelectTrigger size="sm" aria-label={ariaLabel} label={label} className="h-7 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
