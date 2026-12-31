import { IntlMessageFormat } from 'intl-messageformat';
import enMessages from './messages/en.json';
import type { SupportedWebLocale } from '../lib/seoMetadata';

export type WebMessageCatalog = Readonly<Record<string, string>>;

export const EN_MESSAGES: WebMessageCatalog = enMessages as WebMessageCatalog;

const catalogCache = new Map<SupportedWebLocale, WebMessageCatalog>([
  ['en', EN_MESSAGES],
]);

const formatterCache = new Map<string, IntlMessageFormat>();

/** Lazily loads a locale JSON catalog (code-split per language). */
export async function loadWebMessages(
  locale: SupportedWebLocale,
): Promise<WebMessageCatalog> {
  const cached = catalogCache.get(locale);
  if (cached) return cached;
  try {
    const mod = (await import(`./messages/${locale}.json`)) as {
      default: WebMessageCatalog;
    };
    const merged: WebMessageCatalog = { ...EN_MESSAGES, ...mod.default };
    catalogCache.set(locale, merged);
    return merged;
  } catch {
    return EN_MESSAGES;
  }
}

/** Formats an ICU message key with optional interpolation parameters. */
export function formatWebMessage(
  catalog: WebMessageCatalog,
  locale: SupportedWebLocale,
  key: string,
  params?: Readonly<Record<string, string | number | boolean | null | undefined>>,
): string {
  const template = catalog[key] ?? EN_MESSAGES[key] ?? key;
  if (!params || !template.includes('{')) {
    return template;
  }
  const cacheKey = `${locale}:${key}:${template}`;
  let formatter = formatterCache.get(cacheKey);
  if (!formatter) {
    try {
      formatter = new IntlMessageFormat(template, locale);
      formatterCache.set(cacheKey, formatter);
    } catch {
      return template;
    }
  }
  try {
    const rendered = formatter.format(
      params as Record<string, string | number | boolean | Date | null | undefined>,
    );
    return Array.isArray(rendered) ? rendered.join('') : String(rendered);
  } catch {
    return template;
  }
}

