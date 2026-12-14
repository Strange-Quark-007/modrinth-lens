import { Suspense } from 'react';

import { Text } from '@/components/typography/text';
import { ProjectPage } from '@/features/project/project-page';
import { getT } from '@/i18n/utils';

export default async function ProjectRoute() {
  const { t } = await getT();

  return (
    <Suspense
      fallback={
        <Text variant="small" muted className="mx-auto block w-full max-w-7xl px-4 py-6">
          {t('project.loading')}
        </Text>
      }
    >
      <ProjectPage />
    </Suspense>
  );
}
