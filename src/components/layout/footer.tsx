import { Dot } from 'lucide-react';
import Link from 'next/link';

import StrangeQuark from '@/assets/icons/StrangeQuark';
import { Text } from '@/components/typography/text';
import { Badge } from '@/components/ui/badge';
import { CREATOR_NAME, CREATOR_URL, GITHUB_URL, ISSUES_URL } from '@/constants/constants';
import { getT } from '@/i18n/utils';

const FOOTER_LINK_CLASS = 'transition-colors hover:text-foreground';

export async function Footer() {
  const { t } = await getT();

  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <div className="flex items-center gap-2">
            <Text as="span" variant="small" className="font-medium text-foreground/80">
              {t('footer.developedBy')}:
            </Text>
            <Link
              href={CREATOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('footer.creatorAria', { name: CREATOR_NAME })}
              className="inline-flex"
            >
              <StrangeQuark className="size-6 fill-foreground/75 transition-colors hover:fill-foreground" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-sm text-muted-foreground lg:justify-center">
            <a
              href="https://docs.modrinth.com/api/"
              target="_blank"
              rel="noopener noreferrer"
              className={FOOTER_LINK_CLASS}
            >
              {t('footer.apiDocs')}
            </a>
            <Dot className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('footer.openSource')}</span>
            <Dot className="size-4 shrink-0" aria-hidden="true" />
            <Link
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${FOOTER_LINK_CLASS} font-medium text-foreground/80`}
            >
              {t('footer.github')}
            </Link>
            <Dot className="size-4 shrink-0" aria-hidden="true" />
            <Link href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK_CLASS}>
              {t('footer.issues')}
            </Link>
          </div>

          <Text as="p" variant="small" muted className="lg:text-right">
            {t('footer.copyright', { name: CREATOR_NAME })}
          </Text>
        </div>

        <div className="my-6 h-px bg-border" />

        <Text as="p" variant="small" muted className="block leading-relaxed">
          {t('footer.legalDisclaimer')}
        </Text>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Text as="p" variant="small" muted>
            {t('footer.disclaimer')}
          </Text>
          <Badge variant="secondary">{t('footer.activeDevelopment')}</Badge>
        </div>
      </div>
    </footer>
  );
}
