'use client';

import { Info } from 'lucide-react';

import { Text } from '@/components/typography/text';
import { useT } from '@/i18n/utils';

export function TimelineDisclaimer() {
  const { t, richT } = useT();

  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/35 bg-sky-500/8 p-3.5 text-sm leading-relaxed text-sky-900 dark:text-sky-200">
      <Info className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
      <div className="space-y-1.5">
        <Text as="div" variant="inherit" className="font-medium text-sky-950 dark:text-sky-100">
          {t('timeline.disclaimer.title')}
        </Text>
        {richT('timeline.disclaimer.body', {
          classNames: { ul: 'list-disc space-y-1 pl-4' },
        })}
      </div>
    </div>
  );
}
