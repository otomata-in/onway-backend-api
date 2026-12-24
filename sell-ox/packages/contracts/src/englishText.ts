/**
 * English-only listing content policy.
 *
 * Listing titles, descriptions and free-text attribute values are stored in English so
 * search, filters, bulk operations and MCP / public API results stay uniform. UI chrome
 * is translated per user locale and never alters stored listing content.
 */
export const ENGLISH_ONLY_MESSAGE =
  'Please write listing details in English. Sell-Ox shows them in your buyers\' language settings automatically.';

const NON_LATIN_LETTER = /(?![\p{Script=Latin}])\p{L}/u;

/** `true` when `text` contains any letter outside the Latin script (e.g. Malayalam, Hindi, Tamil). */
export function containsNonEnglishScript(text: string): boolean {
  return NON_LATIN_LETTER.test(text);
}

/** Returns dotted field paths (`attributes.brand`) whose string values contain non-English letters. */
export function findNonEnglishAttributeFields(
  attributes: Readonly<Record<string, unknown>> | null | undefined,
): string[] {
  const bad: string[] = [];
  if (!attributes) return bad;
  for (const [key, value] of Object.entries(attributes)) {
    if (typeof value === 'string' && containsNonEnglishScript(value)) {
      bad.push(`attributes.${key}`);
    } else if (Array.isArray(value)) {
      if (value.some((v) => typeof v === 'string' && containsNonEnglishScript(v))) {
        bad.push(`attributes.${key}`);
      }
    }
  }
  return bad;
}
