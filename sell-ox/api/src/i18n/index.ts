import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SUPPORTED_LANGUAGES,
  normalizeLanguageCode,
  type Language,
} from '@sellox/contracts';

export type MessageParams = Readonly<
  Record<string, string | number | boolean | null | undefined>
>;

type MessageCatalog = Readonly<Record<string, string>>;

const MESSAGES_DIR = join(dirname(fileURLToPath(import.meta.url)), 'messages');

const LANGUAGE_ENGLISH_NAMES: ReadonlyMap<Language, string> = new Map(
  SUPPORTED_LANGUAGES.map((entry) => [entry.code, entry.englishName]),
);

function loadCatalogs(): ReadonlyMap<Language, MessageCatalog> {
  const catalogs = new Map<Language, MessageCatalog>();
  if (!existsSync(MESSAGES_DIR)) {
    return catalogs;
  }

  for (const fileName of readdirSync(MESSAGES_DIR)) {
    if (!fileName.endsWith('.json')) {
      continue;
    }
    const rawCode = fileName.slice(0, -'.json'.length);
    const code = normalizeLanguageCode(rawCode);
    // Avoid overwriting 'en' with an unrecognized filename that normalizes to 'en'
    if (code === 'en' && rawCode !== 'en') {
      continue;
    }
    const raw = readFileSync(join(MESSAGES_DIR, fileName), 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof value === 'string') {
          clean[key] = value;
        }
      }
      catalogs.set(code, Object.freeze(clean));
    }
  }

  return catalogs;
}

const MESSAGE_CATALOGS: ReadonlyMap<Language, MessageCatalog> = loadCatalogs();
const ENGLISH_CATALOG: MessageCatalog = MESSAGE_CATALOGS.get('en') ?? Object.freeze({});

/**
 * Resolves a user's `preferredLanguage` (or BCP-47 tag like `ml-IN`, `hi_IN`)
 * to one of the 23 canonical Sell-Ox `Language` codes, falling back to `'en'`.
 */
export function resolveUserLanguage(preferredLanguage?: string | null): Language {
  return normalizeLanguageCode(preferredLanguage);
}

/**
 * Returns the canonical English name for any of the 23 supported language codes
 * (falling back to `'English'`).
 */
export function getLanguageEnglishName(lang?: string | null): string {
  const resolved = resolveUserLanguage(lang);
  return LANGUAGE_ENGLISH_NAMES.get(resolved) ?? 'English';
}

/**
 * Returns the canonical language codes that have a JSON message catalog on disk.
 */
export function getAvailableCatalogLanguages(): readonly Language[] {
  return Object.freeze(Array.from(MESSAGE_CATALOGS.keys()));
}

/**
 * Returns `true` if a dedicated JSON message catalog exists for the normalized language.
 */
export function hasMessageCatalog(lang?: string | null): boolean {
  const resolved = resolveUserLanguage(lang);
  return MESSAGE_CATALOGS.has(resolved);
}

function interpolateParams(template: string, params?: MessageParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const value = params[key];
    if (value === undefined || value === null) {
      return match;
    }
    return String(value);
  });
}

/**
 * Translates `key` for the given user `preferredLanguage` (any of the 23 canonical
 * language codes from `@sellox/contracts`), falling back cleanly to `en` when a
 * catalog or key is missing, and finally to `key` itself.
 *
 * Placeholders use `{param}` syntax.
 */
export function t(
  lang: string | null | undefined,
  key: string,
  params?: MessageParams,
): string {
  const resolved = resolveUserLanguage(lang);
  const catalog = MESSAGE_CATALOGS.get(resolved);
  const template = catalog?.[key] ?? ENGLISH_CATALOG[key] ?? key;
  return interpolateParams(template, params);
}

export interface AiLanguageSteeringOptions {
  /**
   * When `true` (default), instructs the model to keep listing fields in the
   * language the user typed or English.
   */
  readonly keepListingFieldsInInputOrEnglish?: boolean;
}

/**
 * Builds the AI language steering directive when caller language !== `'en'`:
 *   `"Respond in {languageEnglishName}."` (optionally noting listing field language rules).
 * Returns `null` for English callers.
 */
export function buildAiLanguageSteeringInstruction(
  lang?: string | null,
  options: AiLanguageSteeringOptions = {},
): string | null {
  const resolved = resolveUserLanguage(lang);
  if (resolved === 'en') {
    return null;
  }
  const languageEnglishName = getLanguageEnglishName(resolved);
  const keepFields = options.keepListingFieldsInInputOrEnglish ?? true;
  const key = keepFields ? 'ai.language_steering_with_listing_fields' : 'ai.language_steering';
  return t('en', key, { languageEnglishName });
}

/**
 * Appends the AI language steering directive to a system prompt when caller
 * language !== `'en'`. Returns `systemPrompt` unchanged for `'en'`.
 */
export function applyAiLanguageSteering(
  systemPrompt: string,
  lang?: string | null,
  options: AiLanguageSteeringOptions = {},
): string {
  const directive = buildAiLanguageSteeringInstruction(lang, options);
  if (!directive) {
    return systemPrompt;
  }
  return `${systemPrompt}\n${directive}`;
}
