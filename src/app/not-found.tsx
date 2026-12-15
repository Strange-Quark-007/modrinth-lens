import { ArrowLeft, ArrowRight, Telescope } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { Button } from '@/components/ui/button';
import { getT } from '@/i18n/utils';

export const metadata: Metadata = { title: '404' };

export default async function NotFound() {
  const { t } = await getT();

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-7xl items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-lg flex-col items-center rounded-lg border border-border bg-card px-8 py-12 text-center shadow-xs">
        <Telescope className="size-6 text-muted-foreground" aria-hidden="true" />

        <span className="mt-4 font-mono text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
          404
        </span>

        <Heading level={1} className="mt-3 text-2xl font-semibold tracking-tight">
          {t('notFound.title')}
        </Heading>

        <Paragraph className="mt-2 max-w-sm text-sm text-muted-foreground">{t('notFound.description')}</Paragraph>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button nativeButton={false} render={<Link href="/" />}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('notFound.home')}
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/explorer" />}>
            {t('notFound.cta')}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
