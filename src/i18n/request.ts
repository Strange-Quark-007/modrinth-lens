import { getRequestConfig } from 'next-intl/server';

import { DEFAULT_LOCALE } from '@/constants/constants';

/**
 * Expand a flat dotted translation key into a nested messages object.
 *
 * @param target - Messages object to mutate.
 * @param path - Dotted key path.
 * @param value - Translation value to assign.
 */
function setNestedValue(target: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  let current = target;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }

  const lastKey = keys[keys.length - 1];
  current[lastKey] = value;
}

const buildMessages = async (locale: string) => {
  const dictionary = (await import(`../messages/${locale}.json`)).default as Record<string, string>;
  const nested: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(dictionary)) {
    setNestedValue(nested, key, value);
  }

  return nested;
};

export default getRequestConfig(async () => {
  const locale = DEFAULT_LOCALE;
  const messages = await buildMessages(locale);

  return {
    locale,
    messages,
  };
});
