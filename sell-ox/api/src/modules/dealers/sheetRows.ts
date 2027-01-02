import {
  type DealerImportOutcome,
  type DealerImportPreviewDto,
  type DealerImportRow,
  type DealerImportRowResult,
  DealerImportOutcomeSchema,
  type DealerSource,
  E164_PHONE_REGEX,
} from '@sellox/contracts';
import { z } from 'zod';

/**
 * Turns dealer sheet rows into dealers and decides what an import does with each of them.
 * Pure: preview and import call the same code, so what people see is what they get.
 */

/** Found on the map, not given to us by anybody. Hidden from the normal list. */
export const MAP_SOURCES: readonly DealerSource[] = ['OSM', 'GOOGLE_PLACES'];

/** Same limit as the edit form, so an imported dealer can always be saved again. */
const MAX_ALT_PHONES = 10;

const BLANK_MARKERS = new Set([
  '',
  '-',
  '--',
  'na',
  'n/a',
  'nil',
  'none',
  'null',
  'not listed',
  'not available',
]);

const KERALA_DISTRICTS: Readonly<Record<string, readonly string[]>> = {
  Thiruvananthapuram: ['trivandrum', 'trivandram', 'tvm', 'thiruvanathapuram'],
  Kollam: ['quilon'],
  Pathanamthitta: ['pathanamthita'],
  Alappuzha: ['alleppey', 'alappey', 'alapuzha'],
  Kottayam: [],
  Idukki: ['iduki'],
  Ernakulam: ['cochin', 'kochi', 'ekm', 'eranakulam'],
  Thrissur: ['trichur', 'thrissoor'],
  Palakkad: ['palghat', 'palakad'],
  Malappuram: ['malapuram'],
  Kozhikode: ['calicut', 'kozhikkode'],
  Wayanad: ['wynad', 'wayanadu'],
  Kannur: ['cannanore'],
  Kasaragod: ['kasargod', 'kasargode', 'kasaragode'],
};

/** Towns that share a name with the alias of their district, but are a place of their own. */
const DISTINCT_TOWNS = new Set(['kochi', 'cochin']);

function districtKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(?:district|dist)\b/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

const DISTRICT_BY_KEY: ReadonlyMap<string, string> = new Map(
  Object.entries(KERALA_DISTRICTS).flatMap(([district, aliases]) =>
    [district, ...aliases].map((name) => [districtKey(name), district] as const),
  ),
);

/** The official name of a Kerala district, or null when the text is not one. */
export function canonicalDistrict(value: string): string | null {
  return DISTRICT_BY_KEY.get(districtKey(value)) ?? null;
}

/** Trimmed text, or null for an empty cell and for the ways people write "nothing". */
export function readText(value: string | null | undefined): string | null {
  // Postgres cannot store a NUL character.
  const text = (value ?? '').replaceAll('\0', '').trim();
  return BLANK_MARKERS.has(text.toLowerCase()) ? null : text;
}

function readLine(value: string | undefined): string | null {
  return readText(value?.replace(/\s+/g, ' '));
}

function readPhone(text: string): string | null {
  // Excel turns long numbers into 9.44E+09, which has lost digits.
  if (/\d\s*e\s*[+-]?\d/i.test(text)) {
    return null;
  }
  const digits = text.replace(/\.0+$/, '').replace(/\D/g, '');
  if (/^\D*\+/.test(text) && !digits.startsWith('91') && E164_PHONE_REGEX.test(`+${digits}`)) {
    return `+${digits}`;
  }
  const national = digits.replace(/^0{0,2}(?:91)?0?(?=\d{10}$)/, '');
  return /^[1-9]\d{9}$/.test(national) ? `+91${national}` : null;
}

/** Every number in one cell, in order, and the pieces that could not be read. */
export function readPhones(value: string | null | undefined): {
  phones: string[];
  unreadable: string[];
} {
  const phones = new Set<string>();
  const unreadable: string[] = [];
  // The whole cell is checked first, or "n/a" would be split at its slash.
  for (const part of (readText(value) ?? '').split(/[/,;&|\r\n]|\bor\b/i)) {
    const text = readText(part);
    if (text === null) {
      continue;
    }
    const phone = readPhone(text);
    if (phone === null) {
      unreadable.push(text);
    } else {
      phones.add(phone);
    }
  }
  return { phones: [...phones], unreadable };
}

/** Other numbers without repeats and without the main number. */
export function otherPhones(phone: string | null, others: readonly string[]): string[] {
  return [...new Set(others)].filter((other) => other !== phone).slice(0, MAX_ALT_PHONES);
}

/** Last 10 digits of the main number. Older rows hold phones in mixed formats. */
export function phoneKey(phone: string | null): string | null {
  if (phone === null) {
    return null;
  }
  const digits = (readPhones(phone).phones[0] ?? phone).replace(/\D/g, '');
  return digits === '' ? null : digits.slice(-10);
}

/** Town or area from the end of the address: "Kunnicode, Kollam" in Kollam is Kunnicode. */
export function localityFromAddress(address: string | null, district: string | null): string | null {
  if (address === null) {
    return null;
  }
  const parts = address
    .replace(/\([^()]*\)|\[[^[\]]*\]/g, ' ')
    .split(',')
    .map((part) =>
      part
        .replace(/(?:[-–]\s*)?\b\d{3}\s?\d{3}\b/, ' ') // PIN code
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((part) => readText(part) !== null);

  const namesDistrict = (part: string): boolean =>
    district !== null &&
    !DISTINCT_TOWNS.has(part.toLowerCase()) &&
    (canonicalDistrict(part) ?? part).toLowerCase() === district.toLowerCase();

  while (parts.length > 0 && /^(?:kerala|india)$/i.test(parts.at(-1)!)) {
    parts.pop();
  }
  if (parts.length > 0 && namesDistrict(parts.at(-1)!)) {
    parts.pop();
  }
  return parts.at(-1) ?? district;
}

function readWebsite(text: string): string | null {
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const { protocol, hostname, username } = new URL(url);
    const isWeb = protocol === 'https:' || protocol === 'http:';
    return isWeb && hostname.includes('.') && username === '' ? url : null;
  } catch {
    return null;
  }
}

export interface SheetDealer {
  readonly name: string;
  readonly district: string;
  readonly locality: string | null;
  readonly address: string | null;
  readonly phone: string | null;
  readonly altPhones: readonly string[];
  readonly whatsapp: string | null;
  readonly email: string | null;
  readonly websiteUrl: string | null;
  readonly notes: string | null;
  readonly sheetData: Readonly<Record<string, string>>;
}

export interface NormalizedRow {
  readonly rowNumber: number;
  /** False when the name or district is missing; `dealer` is then only good for showing. */
  readonly valid: boolean;
  readonly dealer: Omit<SheetDealer, 'district'> & { readonly district: string | null };
  readonly messages: readonly string[];
}

export function normalizeRow(row: DealerImportRow): NormalizedRow {
  const errors: string[] = [];
  const messages: string[] = [];
  const shorten = (value: string | null, max: number, label: string): string | null => {
    if (value === null || value.length <= max) {
      return value;
    }
    messages.push(`${label} was too long and has been shortened`);
    return value.slice(0, max).trim();
  };
  const readPhoneCell = (value: string | undefined, label: string): string[] => {
    const { phones, unreadable } = readPhones(value);
    messages.push(...unreadable.map((text) => `Could not read the ${label} "${text}"`));
    return phones;
  };

  const name = shorten(readLine(row.name), 160, 'Name');
  if (name === null || name.length < 2) {
    errors.push('Dealer name is missing');
  }

  const typedDistrict = shorten(readLine(row.district), 80, 'District');
  const knownDistrict = typedDistrict === null ? null : canonicalDistrict(typedDistrict);
  const district = knownDistrict ?? typedDistrict;
  if (district === null || district.length < 2) {
    errors.push('District is missing');
  } else if (knownDistrict === null) {
    messages.push('Check the district name');
  }

  const fullAddress = readLine(row.address);
  const locality = localityFromAddress(fullAddress, district)?.slice(0, 120).trim() ?? null;
  const address = shorten(fullAddress, 400, 'Address');

  const [phone = null, ...morePhones] = readPhoneCell(row.phone, 'phone number');
  const alternates = readPhoneCell(row.altPhone, 'alternate number');
  const [whatsapp = null, ...moreWhatsapp] = readPhoneCell(row.whatsapp, 'WhatsApp number');
  const altPhones = otherPhones(phone, [...morePhones, ...alternates, ...moreWhatsapp]);

  const typedEmail = readLine(row.email)?.toLowerCase() ?? null;
  const email = z.string().email().max(200).safeParse(typedEmail).data ?? null;
  if (typedEmail !== null && email === null) {
    messages.push(`Could not read the email "${typedEmail}"`);
  }

  const typedWebsite = readLine(row.websiteUrl);
  const websiteUrl = typedWebsite === null ? null : readWebsite(typedWebsite);
  if (typedWebsite !== null && websiteUrl === null) {
    messages.push(`Could not read the website "${typedWebsite}"`);
  }

  if (phone === null && altPhones.length === 0 && whatsapp === null && email === null) {
    messages.push('No phone number or email');
  }

  return {
    rowNumber: row.rowNumber,
    valid: errors.length === 0,
    dealer: {
      name: name ?? '',
      district,
      locality,
      address,
      phone,
      altPhones,
      whatsapp,
      email,
      websiteUrl,
      notes: readText(row.notes),
      sheetData: Object.fromEntries(
        Object.entries(row.extra ?? {}).flatMap(([column, value]) => {
          const key = readLine(column);
          const text = readText(value);
          return key === null || text === null ? [] : [[key, text]];
        }),
      ),
    },
    messages: [...errors, ...messages],
  };
}

/** The stored side of a match. */
export interface ExistingDealer extends SheetDealer {
  readonly id: string;
  readonly source: DealerSource;
  readonly version: number;
}

export interface PlannedUpdate {
  readonly existing: ExistingDealer;
  /** All values after the update: blanks filled, everything else as it was. */
  readonly merged: SheetDealer;
  /** Plain names of what was filled, for the history. */
  readonly filled: readonly string[];
}

export interface ImportPlan {
  readonly preview: DealerImportPreviewDto;
  readonly creates: readonly SheetDealer[];
  readonly updates: readonly PlannedUpdate[];
}

const FILLABLE = {
  phone: 'phone number',
  whatsapp: 'WhatsApp number',
  email: 'email',
  websiteUrl: 'website',
  address: 'address',
  locality: 'place',
  notes: 'notes',
} as const;

function isBlank(value: string | null): boolean {
  return value === null || value.trim() === '';
}

function fillBlanks(existing: ExistingDealer, row: SheetDealer): PlannedUpdate {
  const filled: string[] = [];
  const values: Partial<Record<keyof typeof FILLABLE, string | null>> = {};
  for (const [key, label] of Object.entries(FILLABLE) as [keyof typeof FILLABLE, string][]) {
    const fill = isBlank(existing[key]) && row[key] !== null;
    values[key] = fill ? row[key] : existing[key];
    if (fill) {
      filled.push(label);
    }
  }

  // Compared by digits, because numbers of older dealers can be in any format.
  const known = new Set([values.phone ?? null, ...existing.altPhones].map(phoneKey));
  const room = Math.max(0, MAX_ALT_PHONES - existing.altPhones.length);
  const newPhones = row.altPhones.filter((phone) => !known.has(phoneKey(phone))).slice(0, room);
  if (newPhones.length > 0) {
    filled.push('other phone numbers');
  }

  const newColumns = Object.entries(row.sheetData).filter(
    ([column]) => !Object.hasOwn(existing.sheetData, column),
  );
  filled.push(...newColumns.map(([column]) => column));

  return {
    existing,
    merged: {
      ...existing,
      ...values,
      altPhones: [...existing.altPhones, ...newPhones],
      sheetData: { ...existing.sheetData, ...Object.fromEntries(newColumns) },
    },
    filled,
  };
}

function placeKey(dealer: Pick<SheetDealer, 'name' | 'district' | 'locality'>): string {
  return [dealer.name, canonicalDistrict(dealer.district) ?? dealer.district, dealer.locality ?? '']
    .map((value) => value.trim().replace(/\s+/g, ' ').toLowerCase())
    .join('\n');
}

/** Keeps the first entry of each key. */
function indexBy<T>(items: readonly T[], keyOf: (item: T) => string | null): Map<string, T> {
  const index = new Map<string, T>();
  for (const item of items) {
    const key = keyOf(item);
    if (key !== null && !index.has(key)) {
      index.set(key, item);
    }
  }
  return index;
}

/**
 * Alternate numbers never match: branches share the number of their head office.
 * @param existing every stored dealer; when two fit, the earlier one in the array is used.
 */
export function planImport(
  rows: readonly DealerImportRow[],
  existing: readonly ExistingDealer[],
): ImportPlan {
  const byPhone = indexBy(existing, (dealer) => phoneKey(dealer.phone));
  const byPlace = indexBy(existing, placeKey);
  // A dealer saved without a number gets it when the corrected sheet is imported again.
  const byPlaceWithoutPhone = indexBy(
    existing.filter((dealer) => phoneKey(dealer.phone) === null),
    placeKey,
  );

  const rowByPhone = new Map<string, number>();
  const rowByPlace = new Map<string, number>();
  const rowByDealer = new Map<string, number>();

  const creates: SheetDealer[] = [];
  const updates: PlannedUpdate[] = [];
  const results: DealerImportRowResult[] = [];

  for (const { rowNumber, valid, dealer, messages } of rows.map(normalizeRow)) {
    const report = (outcome: DealerImportOutcome, reason?: string): void => {
      const { name, district, locality, phone } = dealer;
      results.push({
        rowNumber,
        outcome,
        name,
        district,
        locality,
        phone,
        messages: reason === undefined ? [...messages] : [reason, ...messages],
      });
    };

    if (!valid || dealer.district === null) {
      report('INVALID');
      continue;
    }
    const row: SheetDealer = { ...dealer, district: dealer.district };
    const phone = phoneKey(row.phone);
    const place = placeKey(row);
    const sameNameNoPhone = byPlaceWithoutPhone.get(place);
    const match =
      phone === null
        ? byPlace.get(place)
        : (byPhone.get(phone) ??
          // Two numbers for one name are two branches, so only the first row may fill it.
          (sameNameNoPhone && !rowByDealer.has(sameNameNoPhone.id) ? sameNameNoPhone : undefined));

    const earlierRow =
      (phone === null ? rowByPlace.get(place) : rowByPhone.get(phone)) ??
      (match && rowByDealer.get(match.id));
    if (earlierRow !== undefined) {
      report('DUPLICATE', `Same dealer as row ${earlierRow}`);
      continue;
    }

    if (phone !== null) {
      rowByPhone.set(phone, rowNumber);
    }
    if (!rowByPlace.has(place)) {
      rowByPlace.set(place, rowNumber);
    }

    if (!match) {
      creates.push(row);
      report('NEW');
      continue;
    }
    rowByDealer.set(match.id, rowNumber);
    const update = fillBlanks(match, row);
    if (update.filled.length > 0 || MAP_SOURCES.includes(match.source)) {
      updates.push(update);
      report('UPDATE');
    } else {
      report('SAME');
    }
  }

  const counts = Object.fromEntries(
    DealerImportOutcomeSchema.options.map((outcome) => [
      outcome,
      results.filter((result) => result.outcome === outcome).length,
    ]),
  );
  return { preview: { counts, rows: results }, creates, updates };
}
