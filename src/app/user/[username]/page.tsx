import { Suspense } from 'react';

import { UserPage } from '@/components/user/user-page';
import { getT } from '@/i18n/utils';

export default async function UserRoute() {
  const { t } = await getT();

  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl px-4 py-6 text-sm text-muted-foreground">{t('user.loading')}</div>
      }
    >
      <UserPage />
    </Suspense>
  );
}
