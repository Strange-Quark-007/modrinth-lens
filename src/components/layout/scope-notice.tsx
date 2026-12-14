import { Server } from 'lucide-react';

import { Paragraph } from '@/components/typography/paragraph';
import { Text } from '@/components/typography/text';
import { getT } from '@/i18n/utils';

export async function ScopeNotice() {
  const { t } = await getT();

  return (
    <section>
      <div className="relative flex flex-col gap-2 overflow-hidden rounded-md border border-border/40 bg-muted/20 p-4 pl-5 shadow-sm sm:p-5 sm:pl-6 dark:shadow-secondary">
        <span className="absolute inset-y-0 left-0 w-1 bg-primary/40 dark:bg-primary/45" aria-hidden="true" />
        <div className="flex items-baseline gap-2">
          <Server className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <Text as="span" className="text-sm font-semibold text-foreground">
            {t('scope.servers.title')}
          </Text>
        </div>
        <Paragraph className="text-xs leading-relaxed text-foreground/60 sm:text-sm">
          {t('scope.servers.description')}
        </Paragraph>
      </div>
    </section>
  );
}
