'use client';

import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';

import { Heading } from '@/components/typography/heading';
import { Paragraph } from '@/components/typography/paragraph';
import { Text } from '@/components/typography/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n/utils';

import { RecentlyPublishedFeed } from './recently-published-feed';

const QUICK_FILTERS = [
  { labelKey: 'categories.mod', href: '/explorer?type=mod' },
  { labelKey: 'categories.modpack', href: '/explorer?type=modpack' },
  { labelKey: 'categories.datapack', href: '/explorer?type=datapack' },
  { labelKey: 'categories.resourcepack', href: '/explorer?type=resourcepack' },
  { labelKey: 'categories.plugin', href: '/explorer?type=plugin' },
  { labelKey: 'categories.shader', href: '/explorer?type=shader' },
] as const;

export function HeroSection() {
  const router = useRouter();
  const { t } = useT();
  const [query, setQuery] = useState('');

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/explorer?query=${encodeURIComponent(trimmed)}` : '/explorer');
  }

  return (
    <section className="grid gap-10 border-b border-border pb-10 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="space-y-6">
        <div className="space-y-3">
          <Heading level={1} className="text-2xl font-semibold sm:text-3xl">
            {t('hero.title')}
          </Heading>
          <Paragraph className="max-w-xl text-base text-muted-foreground">{t('hero.description')}</Paragraph>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button render={<Link href="/explorer" />} nativeButton={false}>
            <Text as="span" variant="inherit">
              {t('hero.cta.secondary')}
            </Text>
            <ArrowRight className="size-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="max-w-lg">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('hero.search.placeholder')}
              aria-label={t('hero.search.ariaLabel')}
              className="pl-9"
            />
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {QUICK_FILTERS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md border border-border bg-secondary px-2.5 py-1 text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
            >
              <Text as="span" variant="inherit">
                {t(item.labelKey)}
              </Text>
            </Link>
          ))}
        </div>
      </div>

      <RecentlyPublishedFeed />
    </section>
  );
}
