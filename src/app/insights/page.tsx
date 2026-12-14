import { Suspense } from 'react';

import { Text } from '@/components/typography/text';
import { InsightsPage } from '@/features/insights/insights-page';
import { getT } from '@/i18n/utils';

export default async function InsightsRoute() {
  const { t } = await getT();

  return (
    <Suspense
      fallback={
        <Text variant="small" muted className="mx-auto block w-full max-w-7xl px-4 py-6">
          {t('insights.loading')}
        </Text>
      }
    >
      <InsightsPage />
    </Suspense>
  );
}
