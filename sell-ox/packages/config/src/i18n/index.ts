/**
 * @sellox/config/i18n — Bilingual (`en` / `ml`) Error & Notification Catalogs.
 *
 * Leaf package in the Sell-Ox monorepo DAG (AGENTS.md §3):
 * Zero imports from @sellox/contracts or any other @sellox/* workspace package.
 */

import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '../constants.js';
import {
  ERROR_MESSAGES_EN,
  ERROR_TEMPLATES_EN,
  I18N_ERROR_CODES,
  type I18nErrorCode,
} from './errors.en.js';
import { ERROR_MESSAGES_ML, ERROR_TEMPLATES_ML } from './errors.ml.js';
import {
  extractTemplatePlaceholders,
  interpolateTemplate,
  type TemplateVariables,
} from './templates.js';

export { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, type SupportedLanguage };
export * from './errors.en.js';
export * from './errors.ml.js';
export * from './templates.js';
export * from './regionalLocales.js';

export const ERROR_CATALOGS: Readonly<
  Record<SupportedLanguage, Readonly<Record<I18nErrorCode, string>>>
> = Object.freeze({
  en: ERROR_MESSAGES_EN,
  ml: ERROR_MESSAGES_ML,
});

export const ERROR_TEMPLATE_CATALOGS: Readonly<
  Record<SupportedLanguage, Readonly<Record<I18nErrorCode, string>>>
> = Object.freeze({
  en: ERROR_TEMPLATES_EN,
  ml: ERROR_TEMPLATES_ML,
});

/**
 * Normalizes an `Accept-Language` header or locale tag (`en`, `ml`, `ml-IN`, `en-IN,en;q=0.9`)
 * into a canonical Sell-Ox `SupportedLanguage` (`'en' | 'ml'`).
 */
export function normalizeLanguage(lang?: string | null): SupportedLanguage {
  if (!lang) {
    return DEFAULT_LANGUAGE;
  }
  const primaryTag = lang.split(',')[0]?.trim().toLowerCase() ?? '';
  if (
    primaryTag === 'ml' ||
    primaryTag.startsWith('ml-') ||
    primaryTag.startsWith('ml_')
  ) {
    return 'ml';
  }
  return 'en';
}

/**
 * Returns the full static error message catalog for the requested language (`en` or `ml`).
 */
export function getErrorCatalog(
  lang?: SupportedLanguage | string | null,
): Readonly<Record<I18nErrorCode, string>> {
  return ERROR_CATALOGS[normalizeLanguage(lang)];
}

function hasAllPlaceholders(
  placeholders: readonly string[],
  vars: TemplateVariables,
  lang: SupportedLanguage,
): boolean {
  if (placeholders.length === 0) {
    return false;
  }
  return placeholders.every((key) => {
    if (lang === 'ml') {
      const mlVal = vars[`${key}Ml`];
      if (mlVal !== undefined && mlVal !== null) {
        return true;
      }
    }
    const val = vars[key];
    return val !== undefined && val !== null;
  });
}

/**
 * Formats a localized user-facing error message for any canonical `ErrorCode` in `en` or `ml`.
 *
 * - Without `vars`: returns the clean standalone localized sentence for `code` (zero unresolved `{{...}}`).
 * - With `vars`: if all placeholders of the parameterized template for `code` are supplied,
 *   renders and interpolates the rich parameterized template; otherwise interpolates against
 *   any custom `vars.template` or falls back to the standalone localized message.
 */
export function formatLocalizedError(
  code: I18nErrorCode,
  lang?: SupportedLanguage | string | null,
  vars?: TemplateVariables,
): string {
  const resolvedLang = normalizeLanguage(lang);
  const safeCode: I18nErrorCode = Object.prototype.hasOwnProperty.call(
    ERROR_MESSAGES_EN,
    code,
  )
    ? code
    : 'INTERNAL_ERROR';

  if (vars && Object.keys(vars).length > 0) {
    const paramTemplate = ERROR_TEMPLATE_CATALOGS[resolvedLang][safeCode];
    const placeholders = extractTemplatePlaceholders(paramTemplate);
    if (hasAllPlaceholders(placeholders, vars, resolvedLang)) {
      return interpolateTemplate(paramTemplate, vars, resolvedLang);
    }
    return interpolateTemplate(
      ERROR_CATALOGS[resolvedLang][safeCode],
      vars,
      resolvedLang,
    );
  }

  return ERROR_CATALOGS[resolvedLang][safeCode];
}

export { I18N_ERROR_CODES };

