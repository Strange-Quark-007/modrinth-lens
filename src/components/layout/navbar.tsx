'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

import ModrinthLens from '@/assets/icons/ModrinthLens';
import { ThemeToggle } from '@/components/theme/toggle-theme';
import { useT } from '@/i18n/utils';

const NAV_ITEMS = [
  { href: '/insights', labelKey: 'nav.insights' },
  { href: '/explorer', labelKey: 'nav.explorer' },
] as const;

function NavLinks() {
  const pathname = usePathname();
  const { t } = useT();

  return (
    <nav aria-label={t('aria.primaryNav')} className="hidden items-center gap-1 sm:flex">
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
            {t(item.labelKey)}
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
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-foreground text-xl">
            <ModrinthLens className="size-8 shrink-0" />
            {t('app.name')}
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
