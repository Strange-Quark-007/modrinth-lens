import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { Text } from '@/components/typography/text';
import { BASE_URL } from '@/constants/constants';
import { UserPage } from '@/features/user/user-page';
import { getT } from '@/i18n/utils';

export async function generateMetadata({ params }: PageProps<'/user/[username]'>): Promise<Metadata> {
  const { username } = await params;

  try {
    const res = await fetch(`${BASE_URL}/v2/user/${encodeURIComponent(username)}`, { next: { revalidate: 600 } });
    if (res.ok) {
      const user = (await res.json()) as { name?: string; username?: string };
      const displayName = user.name || user.username;
      if (displayName) {
        return { title: displayName };
      }
    }
  } catch {}

  return { title: username };
}

async function DynamicMarker() {
  await connection();
  return null;
}

export default async function UserRoute() {
  const { t } = await getT();

  return (
    <>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <Suspense
        fallback={
          <Text variant="small" muted className="mx-auto block w-full max-w-7xl px-4 py-6">
            {t('user.loading')}
          </Text>
        }
      >
        <UserPage />
      </Suspense>
    </>
  );
}
