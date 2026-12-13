import Link from 'next/link';

import { Text } from '@/components/typography/text';
import { getT } from '@/i18n/utils';

export async function Footer() {
  const { t } = await getT();

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <Text as="p" variant="small" muted>
          {t('footer.disclaimer')}
        </Text>
        <div className="flex items-center gap-4">
          <Link href="/explorer" className="transition-colors hover:text-foreground">
            <Text as="span" variant="inherit">
              {t('nav.explorer')}
            </Text>
          </Link>
          <a
            href="https://docs.modrinth.com/api/"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-foreground"
          >
            <Text as="span" variant="inherit">
              {t('footer.apiDocs')}
            </Text>
          </a>
        </div>
      </div>
    </footer>
  );
}
