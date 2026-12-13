import { Suspense } from 'react';

import { ExplorerPage } from '@/components/explorer/explorer-page';
import { Text } from '@/components/typography/text';
import { getT } from '@/i18n/utils';

export default async function ExplorerRoute() {
  const { t } = await getT();

  return (
    <Suspense
      fallback={
        <Text variant="small" muted className="mx-auto block w-full max-w-7xl px-4 py-6">
          {t('explorer.loading')}
        </Text>
      }
    >
      <ExplorerPage />
    </Suspense>
  );
}
