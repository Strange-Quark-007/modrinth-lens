'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

import { ThemeToggle } from '@/components/theme/toggle-theme';
import { Text } from '@/components/typography/text';
import { useT } from '@/i18n/utils';

const NAV_ITEMS = [
  { href: '/explorer', labelKey: 'nav.explorer' },
  { href: '/insights', labelKey: 'nav.insights' },
] as const;

function NavLinks() {
  const pathname = usePathname();
  const { t } = useT();

  return (
    <nav aria-label={t('nav.primaryAria')} className="hidden items-center gap-1 sm:flex">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            <Text as="span" variant="inherit">
              {t(item.labelKey)}
            </Text>
          </Link>
        );
      })}
    </nav>
  );
}

export function Navbar() {
  const { t } = useT();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground">
            <Text as="span" variant="inherit">
              {t('app.name')}
            </Text>
          </Link>

          <Suspense fallback={null}>
            <NavLinks />
          </Suspense>
        </div>

        <ThemeToggle />
      </div>
    </header>
  );
}
