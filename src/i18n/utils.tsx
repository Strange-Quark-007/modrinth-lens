import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type React from 'react';

import { DEFAULT_LOCALE } from '@/constants/constants';

/** Flat dotted translation key. */
export type TranslationKey = string;

/** Scalar interpolation values accepted by translation functions. */
export type TranslationValues = Record<string, string | number>;

/** Inline HTML tags supported by rich translations. */
export type RichTag = 'span' | 'p' | 'b' | 'strong' | 'i' | 'em' | 'code' | 'br' | 'ul' | 'ol' | 'li';

/** Values and class overrides accepted by rich translations. */
export type RichTranslationValues = {
  classNames?: Partial<Record<RichTag, string>>;
  [key: string]:
    string | number | ((chunk: React.ReactNode) => React.ReactNode) | Partial<Record<RichTag, string>> | undefined;
};

/** Plain translation function signature. */
export type TranslationFunction = (key: TranslationKey, values?: TranslationValues) => string;

/** Rich translation function signature returning rendered nodes. */
export type RichTranslationFunction = (key: TranslationKey, values?: RichTranslationValues) => React.ReactNode;

/** Plain and rich translation helpers scoped to the active locale. */
export interface Translations {
  t: TranslationFunction;
  richT: RichTranslationFunction;
}

type NextIntlTranslator = ReturnType<typeof useTranslations>;

const createDefaultComponents = (classNames?: Partial<Record<RichTag, string>>) => ({
  span: (chunk: React.ReactNode) => <span className={classNames?.span}>{chunk}</span>,
  p: (chunk: React.ReactNode) => <p className={classNames?.p}>{chunk}</p>,
  b: (chunk: React.ReactNode) => <b className={classNames?.b}>{chunk}</b>,
  strong: (chunk: React.ReactNode) => <strong className={classNames?.strong}>{chunk}</strong>,
  i: (chunk: React.ReactNode) => <i className={classNames?.i}>{chunk}</i>,
  em: (chunk: React.ReactNode) => <em className={classNames?.em}>{chunk}</em>,
  code: (chunk: React.ReactNode) => <code className={classNames?.code}>{chunk}</code>,
  br: () => <br className={classNames?.br} />,
  ul: (chunk: React.ReactNode) => <ul className={classNames?.ul}>{chunk}</ul>,
  ol: (chunk: React.ReactNode) => <ol className={classNames?.ol}>{chunk}</ol>,
  li: (chunk: React.ReactNode) => <li className={classNames?.li}>{chunk}</li>,
});

function createTranslations(translator: NextIntlTranslator): Translations {
  const appName = translator('app.name');

  const t: TranslationFunction = (key, values) => translator(key, { appName, ...values });

  const richT: RichTranslationFunction = (key, values) => {
    const { classNames, ...rest } = values ?? {};
    return translator.rich(key, { ...createDefaultComponents(classNames), appName, ...rest });
  };

  return { t, richT };
}

/**
 * Client hook for plain and rich translations with the app name injected.
 */
export function useT(): Translations {
  return createTranslations(useTranslations());
}

/**
 * Server helper for plain and rich translations with the app name injected.
 */
export async function getT(): Promise<Translations> {
  return createTranslations(await getTranslations({ locale: DEFAULT_LOCALE }));
}
