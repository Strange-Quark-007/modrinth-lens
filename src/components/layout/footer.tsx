import Link from 'next/link';

import { getT } from '@/i18n/utils';

export async function Footer() {
  const { t } = await getT();

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>{t('footer.disclaimer')}</p>
        <div className="flex items-center gap-4">
          <Link href="/approvals" className="transition-colors hover:text-foreground">
            {t('nav.approvals')}
          </Link>
          <Link href="/explorer" className="transition-colors hover:text-foreground">
            {t('nav.explorer')}
          </Link>
          <a
            href="https://docs.modrinth.com/api/"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-foreground"
          >
            {t('footer.apiDocs')}
          </a>
        </div>
      </div>
    </footer>
  );
}
