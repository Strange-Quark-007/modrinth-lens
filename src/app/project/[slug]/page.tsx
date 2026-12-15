import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { Text } from '@/components/typography/text';
import { BASE_URL } from '@/constants/constants';
import { ProjectPage } from '@/features/project/project-page';
import { getT } from '@/i18n/utils';

export async function generateMetadata({ params }: PageProps<'/project/[slug]'>): Promise<Metadata> {
  const { slug } = await params;

  try {
    const res = await fetch(`${BASE_URL}/v2/project/${encodeURIComponent(slug)}`, { next: { revalidate: 600 } });
    if (res.ok) {
      const project = (await res.json()) as { title?: string };
      if (project.title) {
        return { title: project.title };
      }
    }
  } catch {}

  return { title: slug };
}

async function DynamicMarker() {
  await connection();
  return null;
}

export default async function ProjectRoute() {
  const { t } = await getT();

  return (
    <>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <Suspense
        fallback={
          <Text variant="small" muted className="mx-auto block w-full max-w-7xl px-4 py-6">
            {t('project.loading')}
          </Text>
        }
      >
        <ProjectPage />
      </Suspense>
    </>
  );
}
