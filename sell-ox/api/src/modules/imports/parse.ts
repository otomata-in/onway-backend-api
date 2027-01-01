import { createHash } from 'node:crypto';
import {
  LISTING_IMPORT_MAX_ROWS,
  type ItemCondition,
  type ListingImportFormat,
  type ListingImportIssue,
  type ListingImportRow,
  type ListingType,
} from '@sellox/contracts';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { parseIndianPriceInr } from '../partners/catalogIngestion.js';

/**
 * Turns pasted text, CSV or JSON into listing rows (docs/16_LISTING_IMPORT_PORTAL.md §3 step 1).
 * Pure: no database and no network. URLs are stored as labels and never fetched.
 */
export interface ParsedImportRow {
  readonly rowNumber: number;
  readonly row: ListingImportRow;
  readonly sellerPhone: string | null;
  readonly parseIssues: readonly ListingImportIssue[];
}

type ImportField = Exclude<keyof ListingImportRow, 'attributes'> | 'sellerPhone';

/** One ad as raw text, before values are interpreted. The first non-empty value of a field wins. */
interface RawAd {
  readonly fields: Map<ImportField, string>;
  readonly attributes: Map<string, unknown>;
  readonly issues: ListingImportIssue[];
}

const MAX_PRICE = 2_147_483_647;
const MAX_ATTRIBUTE_CHARS = 500;

/** Keys are lower-cased with everything except letters and digits removed. */
const FIELD_ALIASES: ReadonlyMap<string, ImportField> = new Map<string, ImportField>([
  ['ref', 'externalRef'],
  ['reference', 'externalRef'],
  ['externalref', 'externalRef'],
  ['sku', 'externalRef'],
  ['id', 'externalRef'],
  ['category', 'categoryKey'],
  ['categorykey', 'categoryKey'],
  ['type', 'listingType'],
  ['listingtype', 'listingType'],
  ['title', 'title'],
  ['description', 'description'],
  ['desc', 'description'],
  ['details', 'description'],
  ['price', 'priceInr'],
  ['priceinr', 'priceInr'],
  ['pricers', 'priceInr'],
  ['askingprice', 'priceInr'],
  ['negotiable', 'negotiable'],
  ['condition', 'condition'],
  ['locality', 'locality'],
  ['area', 'locality'],
  ['location', 'locality'],
  ['lat', 'lat'],
  ['latitude', 'lat'],
  ['lng', 'lng'],
  ['lon', 'lng'],
  ['long', 'lng'],
  ['longitude', 'lng'],
  ['phone', 'sellerPhone'],
  ['phonenumber', 'sellerPhone'],
  ['sellerphone', 'sellerPhone'],
  ['mobile', 'sellerPhone'],
  ['mobilenumber', 'sellerPhone'],
  ['url', 'sourceUrl'],
  ['link', 'sourceUrl'],
  ['sourceurl', 'sourceUrl'],
]);

const ATTRIBUTE_KEY = /^[a-z0-9_]+$/;
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** Free-text attributes in the category schemas. "3310" stays text here (model names, ISBNs). */
const TEXT_ATTRIBUTE_KEYS: ReadonlySet<string> = new Set([
  'brand',
  'brand_or_author',
  'breed',
  'color',
  'edition',
  'isbn',
  'item_category_tag',
  'license_or_registration',
  'material',
  'model',
  'processor',
  'registration_state',
  'rera_id',
  'size',
  'variant',
]);

const LISTING_TYPE_WORDS: ReadonlyMap<string, ListingType> = new Map<string, ListingType>([
  ['sale', 'SALE'],
  ['sell', 'SALE'],
  ['selling', 'SALE'],
  ['forsale', 'SALE'],
  ['rent', 'RENT'],
  ['rental', 'RENT'],
  ['forrent', 'RENT'],
  ['tolet', 'RENT'],
  ['lease', 'RENT'],
  ['giveaway', 'GIVEAWAY'],
  ['giveitaway', 'GIVEAWAY'],
  ['free', 'GIVEAWAY'],
]);

const CONDITION_WORDS: ReadonlyMap<string, ItemCondition> = new Map<string, ItemCondition>([
  ['new', 'NEW'],
  ['brandnew', 'NEW'],
  ['sealed', 'NEW'],
  ['newsealed', 'NEW'],
  ['likenew', 'LIKE_NEW'],
  ['almostnew', 'LIKE_NEW'],
  ['excellent', 'LIKE_NEW'],
  ['mint', 'LIKE_NEW'],
  ['good', 'GOOD'],
  ['verygood', 'GOOD'],
  ['fair', 'FAIR'],
  ['average', 'FAIR'],
  ['acceptable', 'FAIR'],
  ['forparts', 'FOR_PARTS'],
  ['parts', 'FOR_PARTS'],
  ['partsonly', 'FOR_PARTS'],
  ['forpartsornotworking', 'FOR_PARTS'],
  ['notworking', 'FOR_PARTS'],
  ['faulty', 'FOR_PARTS'],
  ['damaged', 'FOR_PARTS'],
]);

const YES_WORDS: ReadonlySet<string> = new Set(['true', 'yes', 'y', '1', 'negotiable']);
const NO_WORDS: ReadonlySet<string> = new Set([
  'false',
  'no',
  'n',
  '0',
  'fixed',
  'firm',
  'nonnegotiable',
  'notnegotiable',
]);

function unusable(message: string): ApiHttpError {
  return new ApiHttpError('VALIDATION_ERROR', message, { statusCode: 400 });
}

function makeIssue(
  field: string,
  code: string,
  message: string,
  severity: ListingImportIssue['severity'] = 'ERROR',
): ListingImportIssue {
  return { field, code, message, severity };
}

function compactKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Removes characters Postgres cannot store (NUL, half emoji) and outer whitespace. */
function cleanText(text: string): string {
  return text
    .replaceAll('\u0000', '')
    .replace(/\p{Surrogate}/gu, '')
    .trim();
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function clip(text: string, max: number): string {
  return text.length <= max
    ? text
    : text
        .slice(0, max)
        .replace(/[\uD800-\uDBFF]$/, '')
        .trimEnd();
}

/** Echoes a rejected value back to staff, without phone numbers: issues are stored with the row. */
function quote(value: string): string {
  let text = oneLine(value);
  for (const phone of findPhoneNumbers(text).reverse()) {
    text = `${text.slice(0, phone.start)}[phone]${text.slice(phone.end)}`;
  }
  return `"${text.length > 40 ? `${clip(text, 40)}…` : text}"`;
}

function shortHash(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

// ---------------------------------------------------------------------------
// Phones
// ---------------------------------------------------------------------------

/** Returns the E.164 form, or null when the text is not one complete mobile or international number. */
export function normalizePhoneE164(raw: string): string | null {
  const compact = raw
    .normalize('NFKC')
    .trim()
    .replace(/^'/, '')
    .replace(/\.0$/, '')
    .replace(/[\s().\-\u2010-\u2015]/g, '');
  const match = /^(\+|00)?(\d+)$/.exec(compact);
  const digits = match?.[2];
  if (!match || !digits) {
    return null;
  }
  const indian = /^(?:91)?0?([6-9]\d{9})$/.exec(digits);
  if (match[1] === undefined) {
    return indian?.[1] ? `+91${indian[1]}` : null;
  }
  if (digits.startsWith('91')) {
    return digits.length > 10 && indian?.[1] ? `+91${indian[1]}` : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}

export interface FoundPhoneNumber {
  readonly start: number;
  readonly end: number;
  /** Null for landlines, which cannot receive the sign-up OTP. */
  readonly e164: string | null;
}

const DIGIT_RUN = /\d+(?:[ \t\u00A0().\-\u2010-\u2015]{1,3}\d+)*/g;
const YEAR = /^(?:19|20)\d{2}$/;
const UNIT_AFTER =
  /^\s*(?:kms?\b|kilomet|sq|gb\b|tb\b|mah\b|hours?\b|hrs?\b|cc\b|lakh|lac|cr\b|crore|\/-)/i;
const CURRENCY_BEFORE = /(?:₹|\brs\.?|\binr)\s*$/i;

/** Several separate numbers can add up to ten digits ("850000 2018"); these are not phones. */
function looksLikeSeparateNumbers(
  groups: readonly string[],
  before: string,
  after: string,
): boolean {
  if (groups.length < 2) {
    return false;
  }
  if (CURRENCY_BEFORE.test(before) || UNIT_AFTER.test(after)) {
    return true;
  }
  if (groups.every((group) => group.length >= 3 && group.endsWith('00'))) {
    return true;
  }
  return groups.some((group, index) => {
    if (!YEAR.test(group)) {
      return false;
    }
    const previous = groups[index - 1] ?? '';
    const next = groups[index + 1] ?? '';
    const isDate = previous.length <= 2 && index >= 2 && (groups[index - 2] ?? '').length <= 2;
    return isDate || previous.length >= 5 || next.length >= 5;
  });
}

/** Finds phone numbers in free text, including spaced or dashed ones, in reading order. */
export function findPhoneNumbers(text: string): FoundPhoneNumber[] {
  const found: FoundPhoneNumber[] = [];
  for (const run of text.matchAll(DIGIT_RUN)) {
    const groups = [...run[0].matchAll(/\d+/g)].map((match) => ({
      digits: match[0],
      start: run.index + match.index,
      end: run.index + match.index + match[0].length,
    }));
    const runDigits = groups.map((group) => group.digits).join('');
    if (
      /^97[89]\d{10}$/.test(runDigits) ||
      /\bisbn\b[^\p{L}\d]*$/iu.test(text.slice(Math.max(0, run.index - 12), run.index))
    ) {
      continue;
    }

    let first = 0;
    while (first < groups.length) {
      const start = groups[first]!.start;
      const hasPlus = text[start - 1] === '+';
      let digits = '';
      let best: { readonly last: number; readonly e164: string | null } | null = null;
      for (let last = first; last < groups.length; last += 1) {
        digits += groups[last]!.digits;
        if (digits.length > 15) {
          break;
        }
        const e164 = normalizePhoneE164(hasPlus ? `+${digits}` : digits);
        const isLandline = hasPlus ? /^91[1-9]\d{9}$/.test(digits) : /^0[1-9]\d{9}$/.test(digits);
        if (e164 === null && !(isLandline && last - first <= 2)) {
          continue;
        }
        const window = groups.slice(first, last + 1).map((group) => group.digits);
        // Short context only: whole-text slices here would make long inputs quadratic.
        const before = text.slice(Math.max(0, start - 6), start);
        const after = text.slice(groups[last]!.end, groups[last]!.end + 12);
        if (!hasPlus && looksLikeSeparateNumbers(window, before, after)) {
          continue;
        }
        best = { last, e164 };
      }
      if (best) {
        found.push({
          start: hasPlus ? start - 1 : start,
          end: groups[best.last]!.end,
          e164: best.e164,
        });
        first = best.last + 1;
      } else {
        first += 1;
      }
    }
  }
  return found;
}

const CONTACT_LEAD_IN =
  /(?:\b(?:call|contact|phone|ph|mob|mobile|whats\s?app|number|no|me|us|at|on|or|and)\b[\s.:,/&|-]*)+$/i;

/** Cuts phone numbers, and the "call me on" before them, out of one line. */
function removePhones(line: string): {
  readonly text: string;
  readonly phones: FoundPhoneNumber[];
} {
  const phones = findPhoneNumbers(line);
  if (phones.length === 0) {
    return { text: line, phones };
  }
  let text = '';
  let cursor = 0;
  for (const phone of phones) {
    const split = Math.max(cursor, phone.start - 60);
    text += `${line.slice(cursor, split)}${line.slice(split, phone.start).replace(CONTACT_LEAD_IN, '')} `;
    cursor = phone.end;
  }
  text = oneLine(text + line.slice(cursor))
    .replace(/\( ?\)/g, '')
    .replace(/ ([.,;!])/g, '$1');
  let end = text.length;
  while (end > 0 && ' ,:;|/&-'.includes(text[end - 1]!)) {
    end -= 1;
  }
  text = text.slice(0, end).replace(/^[ .,:;|/&-]+/, '');
  return { text, phones };
}

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

/** Whole rupees, or null when the text is not exactly one price. */
function parsePrice(raw: string): number | null {
  if (raw.length > 80) {
    return null;
  }
  const text = raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/(?:₹|\brs\.?(?=\s*\d|\s*$)|\binr(?=\s*\d|\s*$)|\brupees\b)/g, ' ')
    .replace(/(?:\/|\bper\b)\s*month\b|\bp\.?m\b\.?/g, ' ')
    .replace(/\b(?:price|asking|only|slightly|non|not|negotiable|nego|fixed|final|firm)\b/g, ' ')
    .replace(/\/[-=]/g, ' ')
    .replace(/,/g, '')
    .replace(/^[\s:.()-]*(?<!-)(?=\d)|[\s:.()-]+$/g, '')
    .trim();
  const match = /^(\d+(?:\.\d+)?)\s*(crores?|crs?|lakhs?|lacs?|l|k|thousand)?$/.exec(text);
  if (!match?.[1]) {
    return null;
  }
  const isThousands = match[2] === 'k' || match[2] === 'thousand';
  const price = isThousands
    ? Math.round(Number(match[1]) * 1000)
    : parseIndianPriceInr(`${match[1]} ${match[2] ?? ''}`);
  // parseIndianPriceInr answers 0 for anything it cannot read, so only a literal zero may be 0.
  if ((price === 0 && Number(match[1]) !== 0) || price > MAX_PRICE) {
    return null;
  }
  return price;
}

/** Undefined means "not recognised"; null means "the seller left it blank". */
function parseCondition(raw: string): ItemCondition | null | undefined {
  const word = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (word === '' || word === 'na' || word === 'none' || word === 'notapplicable') {
    return /\d/.test(raw) ? undefined : null;
  }
  return CONDITION_WORDS.get(word) ?? CONDITION_WORDS.get(word.replace(/^used/, ''));
}

function parseCoordinate(raw: string, limit: number): number | null {
  const value = /^[+-]?\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : Number.NaN;
  return Math.abs(value) <= limit ? value : null;
}

function parseSourceUrl(raw: string): string | null {
  if (raw.length > 2000 || /\s/.test(raw)) {
    return null;
  }
  try {
    const { protocol } = new URL(raw);
    return protocol === 'http:' || protocol === 'https:' ? raw : null;
  } catch {
    return null;
  }
}

/** Same ad, same key: ignores the fragment and the tracking parameters that change per share. */
function sourceUrlKey(sourceUrl: string): string {
  const url = new URL(sourceUrl);
  url.hash = '';
  for (const name of [...url.searchParams.keys()]) {
    if (/^(?:utm_.*|fbclid|gclid|ref|referral_.*|tracking|mibextid)$/i.test(name)) {
      url.searchParams.delete(name);
    }
  }
  return `${url.host}${url.pathname.replace(/\/+$/, '')}${url.search}`;
}

function coerceAttribute(key: string, text: string): string | number | boolean {
  if (TEXT_ATTRIBUTE_KEYS.has(key)) {
    return text;
  }
  if (/^(?:true|yes)$/i.test(text)) {
    return true;
  }
  if (/^(?:false|no)$/i.test(text)) {
    return false;
  }
  const ungrouped = /^[1-9]\d{0,2}(?:,\d{2,3})+$/.test(text) ? text.replace(/,/g, '') : text;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(ungrouped)) {
    const value = Number(ungrouped);
    if (Math.abs(value) <= Number.MAX_SAFE_INTEGER) {
      return value;
    }
  }
  return text;
}

// ---------------------------------------------------------------------------
// Raw ad -> row
// ---------------------------------------------------------------------------

function createRawAd(): RawAd {
  return { fields: new Map(), attributes: new Map(), issues: [] };
}

function setField(ad: RawAd, field: ImportField, value: string): boolean {
  const text = cleanText(value);
  if (!text || ad.fields.has(field)) {
    return false;
  }
  ad.fields.set(field, text);
  return true;
}

function setAttribute(ad: RawAd, rawKey: string, value: unknown): void {
  const key = rawKey.trim().toLowerCase();
  if (value === null || value === undefined || (typeof value === 'string' && !cleanText(value))) {
    return;
  }
  if (!ATTRIBUTE_KEY.test(key) || UNSAFE_KEYS.has(key)) {
    ad.issues.push(
      makeIssue(
        'attributes',
        'INVALID_ATTRIBUTE_KEY',
        `Attribute name ${quote(rawKey)} cannot be used. Use the category's field name: small letters, digits and underscores only.`,
      ),
    );
    return;
  }
  if (ad.attributes.has(key)) {
    return;
  }
  const shorten = (text: string): string => {
    if (text.length > MAX_ATTRIBUTE_CHARS) {
      ad.issues.push(
        makeIssue(
          `attributes.${key}`,
          'TOO_LONG',
          `The value of "${key}" was longer than ${MAX_ATTRIBUTE_CHARS} characters and has been cut. Check it and shorten it.`,
        ),
      );
    }
    return clip(text, MAX_ATTRIBUTE_CHARS);
  };
  if (typeof value === 'string') {
    ad.attributes.set(key, coerceAttribute(key, shorten(cleanText(value))));
  } else if (typeof value === 'number' || typeof value === 'boolean') {
    ad.attributes.set(key, TEXT_ATTRIBUTE_KEYS.has(key) ? String(value) : value);
  } else if (
    Array.isArray(value) &&
    value.every((item) => ['string', 'number', 'boolean'].includes(typeof item))
  ) {
    ad.attributes.set(
      key,
      value.map((item: unknown) => (typeof item === 'string' ? shorten(cleanText(item)) : item)),
    );
  } else {
    ad.issues.push(
      makeIssue(
        `attributes.${key}`,
        'INVALID_VALUE',
        `The value of "${key}" must be text, a number, true/false or a simple list.`,
      ),
    );
  }
}

/** `attr.fuel` -> `fuel`; null when the name is not an attribute column. */
function attributeColumn(name: string): string | null {
  return /^\s*attr\s*\.(.*)$/is.exec(name)?.[1] ?? null;
}

function buildRow(rowNumber: number, ad: RawAd): ParsedImportRow {
  const { fields } = ad;
  const issues = [...ad.issues];

  const clipped = (field: 'title' | 'description' | 'locality' | 'categoryKey', max: number) => {
    const value = fields.get(field) ?? '';
    const text = field === 'description' ? value : oneLine(value);
    if (text.length > max) {
      issues.push(
        makeIssue(
          field,
          'TOO_LONG',
          `This text was longer than ${max} characters and has been cut. Check it and shorten it.`,
        ),
      );
    }
    return clip(text, max);
  };

  const title = clipped('title', 200);
  const description = clipped('description', 5000);
  const locality = clipped('locality', 120) || null;
  const categoryKey = clipped('categoryKey', 80).toLowerCase();

  let listingType: ListingType = categoryKey.startsWith('free.') ? 'GIVEAWAY' : 'SALE';
  const rawType = fields.get('listingType');
  if (rawType !== undefined) {
    const known = LISTING_TYPE_WORDS.get(compactKey(rawType));
    if (known) {
      listingType = known;
    } else {
      issues.push(
        makeIssue(
          'listingType',
          'INVALID_LISTING_TYPE',
          `Listing type ${quote(rawType)} is not recognised. Choose sale, rent or giveaway.`,
        ),
      );
    }
  }

  let priceInr: number | null = null;
  const rawPrice = fields.get('priceInr');
  if (rawPrice !== undefined) {
    priceInr = parsePrice(rawPrice);
    if (priceInr === null && listingType !== 'GIVEAWAY') {
      issues.push(
        makeIssue(
          'priceInr',
          'INVALID_PRICE',
          `Price ${quote(rawPrice)} could not be read. Enter one amount in rupees, such as 545000 or 5.45 lakh.`,
        ),
      );
    }
  }
  if (listingType === 'GIVEAWAY') {
    if (priceInr !== null && priceInr > 0) {
      issues.push(
        makeIssue(
          'priceInr',
          'GIVEAWAY_PRICE_IGNORED',
          `The price ${quote(rawPrice ?? '')} was set to 0 because this is a giveaway. Change the type if the item is for sale.`,
          'WARNING',
        ),
      );
    }
    priceInr = 0;
  }

  let negotiable = true;
  const rawNegotiable = fields.get('negotiable');
  if (rawNegotiable !== undefined) {
    const word = compactKey(rawNegotiable);
    if (NO_WORDS.has(word)) {
      negotiable = false;
    } else if (!YES_WORDS.has(word)) {
      issues.push(
        makeIssue(
          'negotiable',
          'INVALID_NEGOTIABLE',
          `Negotiable ${quote(rawNegotiable)} is not recognised. Use yes or no.`,
        ),
      );
    }
  }

  let condition: ItemCondition | null = null;
  const rawCondition = fields.get('condition');
  if (rawCondition !== undefined) {
    const parsed = parseCondition(rawCondition);
    if (parsed === undefined) {
      issues.push(
        makeIssue(
          'condition',
          'INVALID_CONDITION',
          `Condition ${quote(rawCondition)} is not recognised. Choose new, like new, good, fair or for parts.`,
        ),
      );
    } else {
      condition = parsed;
    }
  }

  const coordinate = (field: 'lat' | 'lng', label: string, limit: number): number | null => {
    const raw = fields.get(field);
    if (raw === undefined) {
      return null;
    }
    const value = parseCoordinate(raw, limit);
    if (value === null) {
      issues.push(
        makeIssue(
          field,
          'INVALID_COORDINATE',
          `${label} ${quote(raw)} is not valid. Enter a plain number between -${limit} and ${limit}.`,
        ),
      );
    }
    return value;
  };
  const lat = coordinate('lat', 'Latitude', 90);
  const lng = coordinate('lng', 'Longitude', 180);

  let sourceUrl: string | null = null;
  const rawUrl = fields.get('sourceUrl');
  if (rawUrl !== undefined) {
    sourceUrl = parseSourceUrl(rawUrl);
    if (sourceUrl === null) {
      issues.push(
        makeIssue(
          'sourceUrl',
          'INVALID_SOURCE_URL',
          'The link to the original ad was left out because it is not a full http:// or https:// address.',
          'WARNING',
        ),
      );
    }
  }

  let sellerPhone: string | null = null;
  const rawPhone = fields.get('sellerPhone');
  if (rawPhone !== undefined) {
    sellerPhone = normalizePhoneE164(rawPhone);
    if (sellerPhone === null) {
      issues.push(
        makeIssue(
          'sellerPhone',
          'INVALID_PHONE',
          'The seller phone is not valid. Enter one 10-digit Indian mobile number, or a number with its country code such as +971.',
        ),
      );
    }
  }

  let externalRef = oneLine(fields.get('externalRef') ?? '');
  if (externalRef.length > 120) {
    // Keep a hash of the full value so two long references cannot become the same one.
    externalRef = `${clip(externalRef, 100)}-${shortHash(externalRef)}`;
    issues.push(
      makeIssue(
        'externalRef',
        'TOO_LONG',
        'The reference was longer than 120 characters and has been shortened.',
        'WARNING',
      ),
    );
  } else if (!externalRef) {
    const identity = title || oneLine(description);
    externalRef = sourceUrl
      ? `url-${shortHash(sourceUrlKey(sourceUrl))}`
      : `ad-${shortHash(JSON.stringify([identity.toLowerCase(), categoryKey, sellerPhone]))}`;
  }

  return {
    rowNumber,
    row: {
      externalRef,
      sourceUrl,
      categoryKey,
      listingType,
      title,
      description,
      priceInr,
      negotiable,
      condition,
      attributes: Object.fromEntries(ad.attributes),
      locality,
      lat,
      lng,
    },
    sellerPhone,
    parseIssues: issues,
  };
}

/** Column names are shared by the whole file, so one warning on the first row is enough. */
function warnIgnoredNames(ads: readonly RawAd[], ignored: ReadonlySet<string>): void {
  if (ignored.size === 0) {
    return;
  }
  const names = [...ignored].slice(0, 10).map(quote).join(', ');
  ads[0]?.issues.push(
    makeIssue(
      'row',
      'UNKNOWN_COLUMNS',
      `These columns were not imported in any row: ${names}. Name category details "attr.<field>", such as attr.fuel.`,
      'WARNING',
    ),
  );
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

function readCsv(content: string): { readonly rows: string[][]; readonly unclosedQuote: boolean } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let isBlank = true;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i]!;
    if (inQuotes) {
      if (char !== '"') {
        cell += char;
      } else if (content[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = false;
      }
    } else if (char === '"' && isBlank) {
      cell = '';
      inQuotes = true;
      isBlank = false;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
      isBlank = true;
    } else if (char === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      isBlank = true;
    } else {
      cell += char;
      isBlank &&= char === ' ' || char === '\t';
    }
  }
  row.push(cell);
  rows.push(row);
  return {
    rows: rows.filter((cells) => cells.some((value) => cleanText(value) !== '')),
    unclosedQuote: inQuotes,
  };
}

function parseCsv(content: string): RawAd[] {
  const { rows, unclosedQuote } = readCsv(content);
  const [header = [], ...dataRows] = rows;
  const ignored = new Set<string>();
  const columns = header.map((name) => {
    const attribute = attributeColumn(name);
    const field = FIELD_ALIASES.get(compactKey(name));
    if (attribute === null && !field && name.trim()) {
      ignored.add(name.trim());
    }
    return { attribute, field };
  });
  if (!columns.some((column) => column.field)) {
    throw unusable('The first CSV row must hold column names, such as title, price and category.');
  }
  assertRowCount(dataRows.length);

  const ads = dataRows.map((cells, rowIndex) => {
    const ad = createRawAd();
    if (cells.slice(header.length).some((value) => value.trim())) {
      ad.issues.push(
        makeIssue(
          'row',
          'TOO_MANY_COLUMNS',
          'This row has more values than the header, so values may be in the wrong fields. Put quotes around values that contain commas, such as "5,45,000", and import again.',
        ),
      );
    }
    if (unclosedQuote && rowIndex === dataRows.length - 1) {
      ad.issues.push(
        makeIssue(
          'row',
          'UNCLOSED_QUOTE',
          'A quotation mark in this row is never closed, so later rows may be missing. Fix the file and import again.',
        ),
      );
    }
    columns.forEach(({ attribute, field }, index) => {
      const value = cells[index] ?? '';
      if (attribute !== null) {
        setAttribute(ad, attribute, value);
      } else if (field) {
        setField(ad, field, value);
      }
    });
    return ad;
  });
  warnIgnoredNames(ads, ignored);
  return ads;
}

// ---------------------------------------------------------------------------
// JSON
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(content: string): RawAd[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw unusable('The JSON could not be read. Check for missing commas, quotes or brackets.');
  }
  const items: unknown = isPlainObject(parsed) ? parsed['items'] : parsed;
  if (!Array.isArray(items)) {
    throw unusable('The JSON must be a list of ads, or an object with an "items" list.');
  }
  assertRowCount(items.length);

  const ignored = new Set<string>();
  const ads = items.map((item: unknown) => {
    const ad = createRawAd();
    if (!isPlainObject(item)) {
      ad.issues.push(makeIssue('row', 'INVALID_ROW', 'This entry is not an ad object.'));
      return ad;
    }
    for (const [name, value] of Object.entries(item)) {
      const attribute = attributeColumn(name);
      const field = FIELD_ALIASES.get(compactKey(name));
      if (attribute !== null) {
        setAttribute(ad, attribute, value);
      } else if (compactKey(name) === 'attributes') {
        if (isPlainObject(value)) {
          Object.entries(value).forEach(([key, entry]) => setAttribute(ad, key, entry));
        } else if (value !== null && value !== undefined) {
          ad.issues.push(
            makeIssue(
              'attributes',
              'INVALID_VALUE',
              'Attributes must be an object of names and values.',
            ),
          );
        }
      } else if (!field) {
        ignored.add(name);
      } else if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        setField(ad, field, String(value));
      } else if (value !== null && value !== undefined) {
        ad.issues.push(
          makeIssue(
            field,
            'INVALID_VALUE',
            `The value of "${field}" must be plain text or a number.`,
          ),
        );
      }
    }
    return ad;
  });
  warnIgnoredNames(ads, ignored);
  return ads;
}

// ---------------------------------------------------------------------------
// Pasted text
// ---------------------------------------------------------------------------

const AMOUNT = String.raw`\d[\d,]{0,14}(?:\.\d{1,4})?`;
const CURRENCY = String.raw`(?:₹|\brs\.?(?=\s*\d)|\binr(?=\s*\d))\s*`;
const BIG_UNIT = String.raw`\s*(?:crores?|crs?|lakhs?|lacs?)\b`;
const NOT_A_DISTANCE = String.raw`(?!\d)(?!\s*(?:kms?\b|kilomet|miles?\b|sq))`;
const MARKED_PRICE = new RegExp(
  `(?:${CURRENCY}${AMOUNT}(?:${BIG_UNIT}|\\s*[lk]\\b)?|(?<![\\d.,])${AMOUNT}${BIG_UNIT})${NOT_A_DISTANCE}`,
  'gi',
);
/** "5-6 lakh", "₹5 lakh to ₹6 lakh": staff must choose, so no price is taken. */
const PRICE_RANGE = new RegExp(
  `(?:${CURRENCY}${AMOUNT}(?:${BIG_UNIT})?|(?<![\\d.,])${AMOUNT}${BIG_UNIT})\\s*(?:[-–]|to\\b)\\s*(?:${CURRENCY})?\\d` +
    `|(?<![\\d.,])(?!(?:19|20)\\d{2}\\b)${AMOUNT}\\s*(?:[-–]|to\\b)\\s*${AMOUNT}${BIG_UNIT}`,
  'i',
);
const PRICE_FILLER =
  /\b(?:price|asking|rate|cost|expected|amount|only|slightly|non|not|negotiable|nego|fixed|final|firm|rupees)\b/gi;
const FIXED_PRICE = /\b(?:fixed|firm|non[\s-]*negotiable|not\s+negotiable)\b/i;
const OTHER_AMOUNT =
  /\b(?:deposit|advance|emi|serviced?|spent|insurance|repairs?|mrp|worth|bought|loan|paid)\b/i;

const PRICE_WORD = /\b(?:price|asking|expect|rent)/i;

/** "Deposit Rs 50,000" is not the price, but "Rent Rs 18,000, deposit Rs 50,000" has one. */
function isOtherAmount(line: string, amount: string): boolean {
  const before = line.slice(0, line.indexOf(amount));
  return OTHER_AMOUNT.test(before) || (OTHER_AMOUNT.test(line) && !PRICE_WORD.test(before));
}

/** Finds the price in one line; `whole` means the line says nothing else. */
function readPriceLine(
  line: string,
): { readonly amount: string; readonly whole: boolean; readonly marked: boolean } | null {
  if (PRICE_RANGE.test(line)) {
    return null;
  }
  const marked = line.match(MARKED_PRICE)?.[0];
  const rest = line.replace(MARKED_PRICE, ' ').replace(PRICE_FILLER, ' ');
  if (marked !== undefined) {
    return { amount: marked, whole: !/[\p{L}\p{N}]/u.test(rest), marked: true };
  }
  const bare = /^[\s:.-]*(\d[\d,]*(?:\.\d+)?k?)[\s:./=-]*$/i.exec(rest)?.[1];
  if (!bare || bare.replace(/\D/g, '').length < 3 || YEAR.test(bare)) {
    return bare && /k$/i.test(bare) ? { amount: bare, whole: true, marked: false } : null;
  }
  return { amount: bare, whole: true, marked: false };
}

function parsePasteBlock(block: string): RawAd {
  const ad = createRawAd();
  const phones: FoundPhoneNumber[] = [];
  const freeLines: string[] = [];
  let titleAllowed = true;

  const withoutPhones = (line: string): string => {
    const removed = removePhones(line);
    phones.push(...removed.phones);
    return removed.text;
  };

  for (const rawLine of block.split('\n')) {
    const line = cleanText(rawLine);
    const pair = /^([^:]{1,60}):(?!\/\/)(.*)$/.exec(line);
    const name = pair?.[1] ?? '';
    const value = (pair?.[2] ?? '').trim();
    const attribute = pair ? attributeColumn(name) : null;
    const field = FIELD_ALIASES.get(compactKey(name));

    if (attribute !== null) {
      setAttribute(ad, attribute, value);
    } else if (field === 'description') {
      // Later lines continue the description, so none of them may become the title.
      if (!freeLines.some((text) => text)) {
        titleAllowed = false;
      }
      freeLines.push(withoutPhones(value));
    } else if (field === 'title') {
      if (!setField(ad, 'title', withoutPhones(value))) {
        freeLines.push(withoutPhones(value));
      }
    } else if (field && !(compactKey(name) === 'area' && /^\d/.test(value))) {
      // "Area: 1200 sqft" is a size, not a place, so it stays in the description.
      if (value && !setField(ad, field, value)) {
        freeLines.push(withoutPhones(line));
      }
    } else {
      freeLines.push(withoutPhones(line));
    }
  }

  const lines = freeLines.map((text) => ({ text, price: readPriceLine(text) }));
  if (!ad.fields.has('priceInr')) {
    const embedded = lines.filter(
      ({ text, price }) => price?.marked && !price.whole && !isOtherAmount(text, price.amount),
    );
    const chosen =
      lines.find(({ price }) => price?.whole && price.marked) ??
      embedded.find(({ text }) => PRICE_WORD.test(text)) ??
      embedded[0] ??
      lines.find(({ price }) => price?.whole);
    if (chosen?.price) {
      setField(ad, 'priceInr', chosen.price.amount);
      if (FIXED_PRICE.test(chosen.text)) {
        setField(ad, 'negotiable', 'no');
      }
      if (chosen.price.whole) {
        lines.splice(lines.indexOf(chosen), 1);
      }
    }
  }
  if (titleAllowed && !ad.fields.has('title')) {
    const index = lines.findIndex(({ text, price }) => text && !price?.whole);
    const line = lines[index];
    if (line) {
      setField(ad, 'title', line.text);
      lines.splice(index, 1);
    }
  }
  setField(
    ad,
    'description',
    lines
      .map(({ text }) => text)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n'),
  );

  if (phones.length > 0) {
    const explicit = ad.fields.get('sellerPhone');
    const firstMobile = phones.find((phone) => phone.e164 !== null)?.e164;
    if (explicit === undefined && firstMobile) {
      ad.fields.set('sellerPhone', firstMobile);
    }
    const used = explicit === undefined ? firstMobile : normalizePhoneE164(explicit);
    if (phones.some((phone) => phone.e164 === null || phone.e164 !== used)) {
      ad.issues.push(
        makeIssue(
          'sellerPhone',
          'OTHER_PHONE_REMOVED',
          'The text had another phone number, which was removed. Check that the seller phone is the right one.',
          'WARNING',
        ),
      );
    }
  }
  return ad;
}

function parsePaste(content: string): RawAd[] {
  const blocks = content
    .split(/^[^\S\n]*[-\u2010-\u2015]{3,}[^\S\n]*$/m)
    .filter((block) => cleanText(block));
  assertRowCount(blocks.length);
  return blocks.map(parsePasteBlock);
}

// ---------------------------------------------------------------------------

function assertRowCount(count: number): void {
  if (count === 0) {
    throw unusable('No ads were found in the input.');
  }
  if (count > LISTING_IMPORT_MAX_ROWS) {
    throw unusable(
      `The input has ${count} ads. Import at most ${LISTING_IMPORT_MAX_ROWS} at a time.`,
    );
  }
}

/**
 * Parses a whole import. Throws only when the input as a whole cannot be used; a bad value in one
 * row becomes an entry in `parseIssues`, and the row still satisfies `ListingImportRowSchema`.
 */
export function parseImportContent(
  format: ListingImportFormat,
  content: string,
): ParsedImportRow[] {
  const text = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!cleanText(text)) {
    throw unusable('The input is empty.');
  }
  const ads =
    format === 'CSV' ? parseCsv(text) : format === 'JSON' ? parseJson(text) : parsePaste(text);
  return ads.map((ad, index) => buildRow(index + 1, ad));
}
