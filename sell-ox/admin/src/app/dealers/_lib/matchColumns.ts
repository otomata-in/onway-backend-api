import { DEALER_IMPORT_MAX_ROWS, type DealerImportRow } from '@sellox/contracts';
import type { SheetRow, SheetTable } from './readSheet';

export type ImportField = Exclude<keyof DealerImportRow, 'rowNumber' | 'extra'>;

/** The field each column goes to; null keeps the column as extra information. */
export type ColumnMapping = readonly (ImportField | null)[];

export const IMPORT_FIELDS: readonly { readonly value: ImportField; readonly label: string }[] = [
  { value: 'name', label: 'Dealer name' },
  { value: 'district', label: 'District' },
  { value: 'address', label: 'Place / address' },
  { value: 'phone', label: 'Phone' },
  { value: 'altPhone', label: 'Alternate phone' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'websiteUrl', label: 'Website' },
  { value: 'notes', label: 'Notes' },
];

const REQUIRED_FIELDS: readonly ImportField[] = ['name', 'district'];

/** Fields several columns can feed, with what goes between the values. */
const JOINED: Partial<Record<ImportField, string>> = {
  address: ', ',
  altPhone: ' / ',
  notes: '\n',
};

const MAX_CELL = 1000;
const HEADER_SEARCH_ROWS = 30;

const BUSINESS = 'dealer|dealership|showroom|shop|company|business|firm|store|agency';
const PHONE = /\b(phone|mobile|mob|cell|tel|telephone|ph)\b/;

/** First match wins, so "Dealer phone" is a phone and "Dealer address" is an address. */
function matchTitle(title: string): ImportField | null {
  const text = title
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/(\p{L})(\d)/gu, '$1 $2')
    .trim();
  if (/whats ?app|\bwa (number|no)\b/.test(text)) {
    return 'whatsapp';
  }
  if (/\be ?mail/.test(text)) {
    return 'email';
  }
  if (PHONE.test(text) || /^(contact|number)s?( (number|no|detail|info))?s?$/.test(text)) {
    return /\b(alt|alternate|alternative|second|secondary|other|another|additional|extra|landline|office|2|two)\b/.test(
      text,
    )
      ? 'altPhone'
      : 'phone';
  }
  if (/\b(alt|alternate|alternative|second|secondary|other|additional|landline)\b.*\b(contact|number|no)s?\b|^(contact|number) (2|two)$|^landline$/.test(text)) {
    return 'altPhone';
  }
  if (/\b(website|web site|url|web)\b/.test(text)) {
    return 'websiteUrl';
  }
  if (/\b(district|dist)\b|ജില്ല/.test(text)) {
    return 'district';
  }
  if (/\b(address|location|place|town|city|area|locality|street)\b/.test(text)) {
    return /\b(map|maps|link|lat|latitude|long|longitude|code)\b/.test(text) ? null : 'address';
  }
  if (/\b(notes?|remarks?|comments?)\b/.test(text)) {
    return 'notes';
  }
  if (/\b(person|owner|proprietor|manager)\b/.test(text)) {
    return null;
  }
  if (
    /^name( of .*)?$/.test(text) ||
    new RegExp(`^(the |used |car |cars )*(${BUSINESS})s?$|\\b(${BUSINESS})s?\\b.*\\bname\\b`).test(text)
  ) {
    return 'name';
  }
  return null;
}

/**
 * One column per field, except the fields that join several. A second phone column is an
 * alternate, and a lone "Office phone" is the phone.
 */
export function matchColumns(titles: readonly string[]): ColumnMapping {
  const mapping: (ImportField | null)[] = [];
  for (const title of titles) {
    let field = matchTitle(title);
    if (field === 'phone' && mapping.includes('phone')) {
      field = 'altPhone';
    }
    mapping.push(field && (field in JOINED || !mapping.includes(field)) ? field : null);
  }
  if (!mapping.includes('phone') && mapping.includes('altPhone')) {
    mapping[mapping.indexOf('altPhone')] = 'phone';
  }
  return mapping;
}

/** Index of the row with the column titles: sheets often start with a heading or blank lines. */
export function findTitleRow(rows: readonly SheetRow[]): number {
  let best = 0;
  let bestScore = 0;
  rows.slice(0, HEADER_SEARCH_ROWS).forEach((row, index) => {
    const score = new Set(matchColumns(row.cells).filter(Boolean)).size;
    if (score > bestScore) {
      best = index;
      bestScore = score;
    }
  });
  return best;
}

export function columnCount(table: SheetTable): number {
  return table.rows.reduce((most, row) => Math.max(most, row.cells.length), 0);
}

function columnLetter(index: number): string {
  const rest = Math.floor(index / 26);
  return (rest > 0 ? columnLetter(rest - 1) : '') + String.fromCharCode(65 + (index % 26));
}

/** `titleRow` is an index into `table.rows`, or -1 when the sheet has no titles. */
export function columnTitles(table: SheetTable, titleRow: number): string[] {
  const cells = table.rows[titleRow]?.cells ?? [];
  const used = new Set<string>();
  return Array.from({ length: columnCount(table) }, (_, index) => {
    const title = cells[index]?.replace(/\s+/g, ' ') || `Column ${columnLetter(index)}`;
    const unique = used.has(title) ? `${title} (${columnLetter(index)})` : title;
    used.add(unique);
    return unique;
  });
}

export function assignColumn(
  mapping: ColumnMapping,
  column: number,
  field: ImportField | null,
): ColumnMapping {
  return mapping.map((current, index) => {
    if (index === column) {
      return field;
    }
    return field && current === field && !(field in JOINED) ? null : current;
  });
}

export function missingFields(mapping: ColumnMapping): string[] {
  return IMPORT_FIELDS.filter(
    ({ value }) => REQUIRED_FIELDS.includes(value) && !mapping.includes(value),
  ).map(({ label }) => label);
}

export function dataRows(table: SheetTable, titleRow: number): readonly SheetRow[] {
  return table.rows.slice(titleRow + 1);
}

export function tooManyRowsMessage(rowCount: number): string | null {
  const limit = DEALER_IMPORT_MAX_ROWS.toLocaleString('en-IN');
  return rowCount > DEALER_IMPORT_MAX_ROWS
    ? `This sheet has ${rowCount.toLocaleString('en-IN')} dealers. You can import up to ${limit} at a time. Split it into smaller sheets.`
    : null;
}

export function buildImportRows(
  table: SheetTable,
  titleRow: number,
  mapping: ColumnMapping,
): DealerImportRow[] {
  const titles = columnTitles(table, titleRow);
  return dataRows(table, titleRow).map(({ rowNumber, cells }) => {
    const values: Partial<Record<ImportField, string>> = {};
    const extra: [string, string][] = [];
    cells.forEach((cell, index) => {
      if (!cell) {
        return;
      }
      const field = mapping[index];
      if (!field) {
        extra.push([titles[index] as string, cell.slice(0, MAX_CELL)]);
        return;
      }
      const before = values[field];
      values[field] = (before ? `${before}${JOINED[field] ?? ' '}${cell}` : cell).slice(0, MAX_CELL);
    });
    return {
      rowNumber,
      ...values,
      ...(extra.length > 0 ? { extra: Object.fromEntries(extra) } : {}),
    };
  });
}
