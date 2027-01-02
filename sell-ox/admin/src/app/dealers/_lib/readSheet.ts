import type { CellObject, WorkSheet } from 'xlsx';
import { decodeText, parseDelimited } from './delimited';

export interface SheetRow {
  /** As numbered in the sheet, starting at 1. */
  readonly rowNumber: number;
  readonly cells: readonly string[];
}

export interface SheetTable {
  readonly name: string;
  /** Rows with at least one filled cell. */
  readonly rows: readonly SheetRow[];
}

export const SHEET_ACCEPT = '.xlsx,.xls,.ods,.csv,.tsv';

export async function readSheetFile(file: File): Promise<SheetTable[]> {
  const extension = /\.([a-z]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? '';
  if (!SHEET_ACCEPT.split(',').includes(`.${extension}`)) {
    throw new Error('Choose an Excel, ODS or CSV file (.xlsx, .xls, .ods, .csv, .tsv).');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const tables =
    extension === 'csv' || extension === 'tsv'
      ? [readText(decodeText(bytes), file.name)]
      : await readWorkbook(bytes);
  const filled = tables.filter((table) => table.rows.length > 0);
  if (filled.length === 0) {
    throw new Error('This sheet is empty.');
  }
  return filled;
}

export function readText(text: string, name: string): SheetTable {
  return { name, rows: toRows(parseDelimited(text).entries()) };
}

export async function readWorkbook(bytes: Uint8Array): Promise<SheetTable[]> {
  const { read, utils } = await import('xlsx');
  let workbook;
  try {
    // `raw` keeps text as text in .xls files that are really web pages saved by other software.
    workbook = read(bytes, { type: 'array', raw: true, cellFormula: false, cellHTML: false });
  } catch (error) {
    throw new Error(
      error instanceof Error && /password/i.test(error.message)
        ? 'This file has a password. Remove the password and try again.'
        : 'This file could not be read. Save it again as .xlsx and try once more.',
    );
  }
  return workbook.SheetNames.filter(
    (_, index) => !workbook.Workbook?.Sheets?.[index]?.Hidden,
  ).map((name) => ({
    name,
    rows: readWorksheet(workbook.Sheets[name] ?? {}, utils.decode_cell),
  }));
}

/**
 * Walks the filled cells only: some sheets claim a million rows because a whole column was
 * coloured. Cells merged downwards, such as one district beside many dealers, count for each row.
 */
function readWorksheet(
  sheet: WorkSheet,
  decodeCell: (address: string) => { r: number; c: number },
): SheetRow[] {
  const grid = new Map<number, string[]>();
  const put = (r: number, c: number, value: string) => {
    const row = grid.get(r) ?? [];
    row[c] = value;
    grid.set(r, row);
  };
  for (const [address, cell] of Object.entries(sheet)) {
    if (!address.startsWith('!')) {
      const { r, c } = decodeCell(address);
      put(r, c, cellText(cell as CellObject));
    }
  }
  for (const { s, e } of sheet['!merges'] ?? []) {
    const value = grid.get(s.r)?.[s.c];
    for (let r = s.r + 1; value && r <= e.r; r += 1) {
      if (grid.has(r)) {
        put(r, s.c, value);
      }
    }
  }
  return toRows([...grid.entries()].sort(([a], [b]) => a - b));
}

function toRows(entries: Iterable<[number, string[]]>): SheetRow[] {
  const rows: SheetRow[] = [];
  for (const [index, values] of entries) {
    const cells = Array.from(values, (value) => (value ?? '').trim());
    if (cells.some(Boolean)) {
      rows.push({ rowNumber: index + 1, cells });
    }
  }
  return rows;
}

/** What the person sees in the cell, except that long numbers such as phones are never shortened. */
function cellText(cell: CellObject): string {
  if (cell.t === 'e' || cell.t === 'z' || cell.v === undefined) {
    return '';
  }
  const shown = cell.w ?? String(cell.v);
  const isLongNumber =
    cell.t === 'n' && Number.isInteger(cell.v) && Math.abs(cell.v as number) >= 1e7;
  return isLongNumber && /[.,E]/i.test(shown) ? String(cell.v) : shown;
}
