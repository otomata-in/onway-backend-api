import crypto from 'node:crypto';
import { BRAND_CONSTANTS } from '@sellox/config';

/**
 * Crockford Base32 alphabet (32 symbols) excluding visually ambiguous or
 * accidental-word vowels `I`, `L`, `O`, `U` (00 D-25, 03 §7.1).
 */
export const CROCKFORD_BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' as const;

export const PUBLIC_CODE_PREFIX = BRAND_CONSTANTS.PUBLIC_CODE_PREFIX; // 'SX-'
export const PUBLIC_CODE_BODY_LENGTH = 6 as const;

/** Canonical validator regex for `SX-XXXXXX` excluding `I`, `L`, `O`, `U`. */
export const PUBLIC_CODE_REGEX = /^SX-[0-9A-HJ-KM-NP-TV-Z]{6}$/;

/**
 * Generates a cryptographically random Crockford Base32 listing public code
 * formatted as `SX-XXXXXX` (e.g. `SX-7K3P9Q`).
 *
 * Uses `byte & 0x1f` over `crypto.randomBytes(6)` — since `32` divides `256`
 * evenly (`256 = 8 * 32`), every character has uniform `1/32` probability
 * with zero modulo bias.
 */
export function generatePublicCode(): string {
  const bytes = crypto.randomBytes(PUBLIC_CODE_BODY_LENGTH);
  let body = '';
  for (let i = 0; i < PUBLIC_CODE_BODY_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    body += CROCKFORD_BASE32_ALPHABET[byte & 0x1f];
  }
  return `${PUBLIC_CODE_PREFIX}${body}`;
}

/**
 * Generates a deterministic `SX-XXXXXX` Crockford Base32 code from an arbitrary
 * seed string via `SHA-256` (used by deterministic seed catalogs in `P0-DB-04`).
 */
export function generateDeterministicPublicCode(seed: string): string {
  if (!seed || seed.trim().length === 0) {
    throw new Error('seed must be a non-empty string');
  }
  const digest = crypto.createHash('sha256').update(seed).digest();
  let body = '';
  for (let i = 0; i < PUBLIC_CODE_BODY_LENGTH; i += 1) {
    const byte = digest[i] ?? 0;
    body += CROCKFORD_BASE32_ALPHABET[byte & 0x1f];
  }
  return `${PUBLIC_CODE_PREFIX}${body}`;
}

/**
 * Strictly validates that `code` matches canonical `SX-XXXXXX` Crockford Base32
 * uppercase format (rejecting `I`, `L`, `O`, `U`, lowercase, or missing prefix).
 */
export function isValidPublicCode(code: string): boolean {
  return typeof code === 'string' && PUBLIC_CODE_REGEX.test(code);
}

/**
 * Normalizes human-entered public codes (e.g. from search or support lookup):
 * trims whitespace, uppercases, optionally inserts missing hyphen after `SX`,
 * folds Crockford lookalikes (`O -> 0`, `I/L -> 1`), and returns the canonical
 * `SX-XXXXXX` string if valid — or `null` if invalid (e.g. contains `U`).
 */
export function normalizePublicCode(input: string): string | null {
  if (typeof input !== 'string') {
    return null;
  }

  let cleaned = input.trim().toUpperCase().replace(/[\s_]+/g, '');
  if (cleaned.startsWith('SX') && !cleaned.startsWith('SX-') && cleaned.length === 8) {
    cleaned = `SX-${cleaned.slice(2)}`;
  }

  if (!cleaned.startsWith(PUBLIC_CODE_PREFIX)) {
    return null;
  }

  const rawBody = cleaned.slice(PUBLIC_CODE_PREFIX.length);
  if (rawBody.length !== PUBLIC_CODE_BODY_LENGTH) {
    return null;
  }

  const foldedBody = rawBody.replace(/O/g, '0').replace(/[IL]/g, '1');
  const candidate = `${PUBLIC_CODE_PREFIX}${foldedBody}`;
  return isValidPublicCode(candidate) ? candidate : null;
}
