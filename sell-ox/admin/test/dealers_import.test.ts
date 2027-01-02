import { ImportDealersBodySchema } from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import { utils, write, type WorkBook } from 'xlsx';
import { decodeText, parseDelimited } from '../src/app/dealers/_lib/delimited';
import {
  describeImport,
  importAction,
  sortResults,
} from '../src/app/dealers/_lib/importSummary';
import {
  assignColumn,
  buildImportRows,
  columnTitles,
  findTitleRow,
  matchColumns,
  missingFields,
  tooManyRowsMessage,
} from '../src/app/dealers/_lib/matchColumns';
import { readSheetFile, readText, readWorkbook } from '../src/app/dealers/_lib/readSheet';

const TITLES = [
  'District',
  'Dealer Name',
  'Location',
  'Contact Number',
  'Alternate Contact',
  'WhatsApp Number',
  'Email',
];

function toBytes(workbook: WorkBook, bookType: 'xlsx' | 'biff8' | 'ods' = 'xlsx'): Uint8Array {
  return new Uint8Array(write(workbook, { type: 'array', bookType }) as ArrayBuffer);
}

function book(rows: unknown[][], name = 'Dealers'): WorkBook {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, utils.aoa_to_sheet(rows), name);
  return workbook;
}

describe('matching columns', () => {
  it("matches the team's own sheet without help", () => {
    expect(matchColumns(TITLES)).toEqual([
      'district',
      'name',
      'address',
      'phone',
      'altPhone',
      'whatsapp',
      'email',
    ]);
  });

  it.each([
    ['Name', 'name'],
    ['Name of Dealer', 'name'],
    ['Showroom', 'name'],
    ['Dealer Phone', 'phone'],
    ['Mob. No', 'phone'],
    ['Ph', 'phone'],
    ['Dealer Address', 'address'],
    ['Town', 'address'],
    ['E-mail ID', 'email'],
    ['Whats App', 'whatsapp'],
    ['Web site', 'websiteUrl'],
    ['Remarks', 'notes'],
    ['DIST.', 'district'],
    ['Contact person', null],
    ['Owner name', null],
    ['GST Number', null],
    ['Sl. No', null],
    ['Google map location', null],
    ['Pin code', null],
    ['Status', null],
  ])('%s', (title, field) => {
    expect(matchColumns([title])).toEqual([field]);
  });

  it('uses a second phone column as an alternate, and a lone office phone as the phone', () => {
    expect(matchColumns(['Phone 1', 'Phone 2', 'Mobile'])).toEqual(['phone', 'altPhone', 'altPhone']);
    expect(matchColumns(['Mobile', 'Phone'])).toEqual(['phone', 'altPhone']);
    expect(matchColumns(['Office phone'])).toEqual(['phone']);
  });

  it('gives a field to one column, except fields that join', () => {
    const mapping = matchColumns(['Name', 'Dist', 'Place']);
    expect(assignColumn(mapping, 2, 'name')).toEqual([null, 'district', 'name']);
    expect(assignColumn(mapping, 0, 'address')).toEqual(['address', 'district', 'address']);
    expect(missingFields(assignColumn(mapping, 0, null))).toEqual(['Dealer name']);
    expect(missingFields(mapping)).toEqual([]);
  });
});

describe('reading sheets', () => {
  it('finds the titles below a heading and keeps the sheet row numbers', async () => {
    const [table] = await readWorkbook(
      toBytes(
        book([
          ['Used car dealers in Kerala'],
          [],
          TITLES,
          ['Kollam', 'Green Leaf Cars', 'Ayathil, Kollam', '098100 00001', 'Not listed', '', ''],
          [],
          ['Kannur', 'City Wheels', 'Kannur', 9810000002, '', '', 'a@example.com'],
        ]),
      ),
    );
    const titleRow = findTitleRow(table!.rows);
    expect(table!.rows[titleRow]?.rowNumber).toBe(3);
    const rows = buildImportRows(table!, titleRow, matchColumns(columnTitles(table!, titleRow)));
    expect(rows).toEqual([
      {
        rowNumber: 4,
        district: 'Kollam',
        name: 'Green Leaf Cars',
        address: 'Ayathil, Kollam',
        phone: '098100 00001',
        altPhone: 'Not listed',
      },
      {
        rowNumber: 6,
        district: 'Kannur',
        name: 'City Wheels',
        address: 'Kannur',
        phone: '9810000002',
        email: 'a@example.com',
      },
    ]);
    expect(ImportDealersBodySchema.safeParse({ fileName: 'x.xlsx', rows }).success).toBe(true);
  });

  it.each(['xlsx', 'biff8', 'ods'] as const)('keeps long numbers whole (%s)', async (type) => {
    const workbook = book([['Name', 'Mobile', 'Phone 2', 'Price'], ['A', 919810000003, 9810000004, 1.5]]);
    const sheet = workbook.Sheets['Dealers']!;
    sheet['C2'] = { t: 'n', v: 9810000004, z: '#,##0' };
    const [table] = await readWorkbook(toBytes(workbook, type));
    expect(table!.rows[1]?.cells).toEqual(['A', '919810000003', '9810000004', '1.5']);
  });

  it('repeats a district that is merged over several dealers, but not a wide heading', async () => {
    const workbook = book([
      ['All dealers', null, null],
      ['District', 'Name', 'Phone'],
      ['Kollam', 'A Cars', '1'],
      [null, 'B Cars', '2'],
    ]);
    workbook.Sheets['Dealers']!['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
      { s: { r: 2, c: 0 }, e: { r: 3, c: 0 } },
    ];
    const [table] = await readWorkbook(toBytes(workbook));
    expect(table!.rows[0]?.cells.filter(Boolean)).toEqual(['All dealers']);
    expect(table!.rows[3]?.cells).toEqual(['Kollam', 'B Cars', '2']);
  });

  it('offers every visible sheet with rows', async () => {
    const workbook = book([['Name'], ['A']], 'First');
    utils.book_append_sheet(workbook, utils.aoa_to_sheet([]), 'Empty');
    utils.book_append_sheet(workbook, utils.aoa_to_sheet([['Name'], ['B']]), 'Hidden');
    utils.book_append_sheet(workbook, utils.aoa_to_sheet([['Name'], ['C']]), 'Last');
    workbook.Workbook = { Sheets: [{}, {}, { Hidden: 1 }, {}] };
    const file = new File([toBytes(workbook) as BlobPart], 'dealers.xlsx');
    expect((await readSheetFile(file)).map(({ name }) => name)).toEqual(['First', 'Last']);
  });

  it('keeps leading zeros, quotes and line breaks in CSV', async () => {
    const csv = '\uFEFFName,Phone,Address\r\n"Cars ""R"" Us",09810000001,"Main Rd,\nKollam"\r\n';
    const [table] = await readSheetFile(new File([csv], 'dealers.csv'));
    expect(table!.rows.map(({ cells }) => cells)).toEqual([
      ['Name', 'Phone', 'Address'],
      ['Cars "R" Us', '09810000001', 'Main Rd,\nKollam'],
    ]);
  });

  it('reads pasted cells and semicolon files', () => {
    expect(parseDelimited('Name\tPlace\nA, B\tKollam')).toEqual([
      ['Name', 'Place'],
      ['A, B', 'Kollam'],
    ]);
    expect(parseDelimited('Name;Phone\nA;01')).toEqual([
      ['Name', 'Phone'],
      ['A', '01'],
    ]);
  });

  it('decodes text saved by Excel', () => {
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00]))).toBe('A');
    expect(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9]))).toBe('Café');
    expect(decodeText(new TextEncoder().encode('കാർ'))).toBe('കാർ');
  });

  it('says what is wrong with a file', async () => {
    await expect(readSheetFile(new File(['x'], 'photo.png'))).rejects.toThrow(/Choose an Excel/);
    await expect(readSheetFile(new File(['\n\n'], 'a.csv'))).rejects.toThrow(/empty/);
  });
});

describe('import rows', () => {
  it('joins columns and keeps the rest as extra information', () => {
    const table = readText(
      'Name,Dist,Place,Town,Phone,Alt phone,Landline,Stock,,Stock\nA,Kollam,Ayathil,Kollam,1,2,3,45,x,9',
      'a.csv',
    );
    const mapping = matchColumns(columnTitles(table, 0));
    expect(buildImportRows(table, 0, mapping)).toEqual([
      {
        rowNumber: 2,
        name: 'A',
        district: 'Kollam',
        address: 'Ayathil, Kollam',
        phone: '1',
        altPhone: '2 / 3',
        extra: { Stock: '45', 'Column I': 'x', 'Stock (J)': '9' },
      },
    ]);
  });

  it('can use a sheet without titles', () => {
    const table = readText('A Cars,Kollam\nB Cars,Kannur', 'a.csv');
    expect(columnTitles(table, -1)).toEqual(['Column A', 'Column B']);
    expect(buildImportRows(table, -1, ['name', 'district'])).toHaveLength(2);
  });

  it('warns above the row limit', () => {
    expect(tooManyRowsMessage(2000)).toBeNull();
    expect(tooManyRowsMessage(2001)).toContain('2,001');
  });
});

describe('import summary', () => {
  const row = (rowNumber: number, outcome: 'NEW' | 'SAME' | 'INVALID', messages: string[] = []) => ({
    rowNumber,
    outcome,
    messages,
    name: 'A',
    district: null,
    locality: null,
    phone: null,
  });

  it('puts problems first', () => {
    const rows = [row(2, 'SAME'), row(3, 'NEW'), row(4, 'NEW', ['Check']), row(5, 'INVALID', ['Bad'])];
    expect(sortResults(rows).map(({ rowNumber }) => rowNumber)).toEqual([5, 4, 3, 2]);
  });

  it('says what the button will do', () => {
    expect(importAction({ NEW: 1 })).toBe('Import 1 dealer');
    expect(importAction({ NEW: 20, UPDATE: 3 })).toBe('Import 20 dealers, fill blanks for 3');
    expect(importAction({ UPDATE: 2 })).toBe('Fill blanks for 2 dealers');
    expect(importAction({ SAME: 4, INVALID: 1 })).toBeNull();
    expect(describeImport({ createdCount: 24, updatedCount: 0, skippedCount: 2 })).toBe(
      '24 added, 2 skipped',
    );
  });
});
