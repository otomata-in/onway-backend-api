import type { DealerImportRow } from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import {
  type ExistingDealer,
  canonicalDistrict,
  localityFromAddress,
  normalizeRow,
  phoneKey,
  planImport,
  readPhones,
  readText,
} from '../src/modules/dealers/sheetRows.js';
import { endOfTodayInIndia } from '../src/modules/dealers/service.js';
import { contentDisposition } from '../src/plugins/s3.js';

/** District | Dealer Name | Location | Contact Number | Alternate Contact | WhatsApp | Email */
function sheetRow(rowNumber: number, line: string): DealerImportRow {
  const [district, name, address, phone, altPhone, whatsapp, email] = line.split(' | ');
  return { rowNumber, district, name, address, phone, altPhone, whatsapp, email };
}

const REAL_ROWS = [
  'Thiruvananthapuram | X Drive Pre Owned Cars LLP | Bypass Rd (opp. UST Global), Kulathoor, Kazhakkoottam | 096569 55588 | Not listed | 096569 55588 | Not listed',
  'Thiruvananthapuram | Indus Motors Pre-Owned Cars | Chenthi Junction, Pongummoodu, Sreekaryam | +91 97459 97847 | 0484 7122586 | Not listed | tvmtvmgr@indusmotor.com',
  'Pathanamthitta | VTJ Motors | Pathanamthitta | 094466 36457 | 8075344309 / 8075350759 | 094466 36457 | Not listed',
  'Ernakulam | True Value Pathadipalam | Pathadipalam, Edappally, Kochi | 08071 650 278 | Not listed | Not listed | Not listed',
].map((line, index) => sheetRow(index + 2, line));

const row = (values: Partial<DealerImportRow>): DealerImportRow => ({
  rowNumber: 2,
  name: 'Metro Cars',
  district: 'Ernakulam',
  ...values,
});

const stored = (values: Partial<ExistingDealer>): ExistingDealer => ({
  id: 'dealer-1',
  source: 'SHEET',
  version: 1,
  name: 'Metro Cars',
  district: 'Ernakulam',
  locality: 'Kochi',
  address: 'Kochi',
  phone: '+919895166559',
  altPhones: [],
  whatsapp: null,
  email: null,
  websiteUrl: null,
  notes: null,
  sheetData: {},
  ...values,
});

const outcomes = (rows: DealerImportRow[], existing: ExistingDealer[] = []) =>
  planImport(rows, existing).preview.rows.map((result) => result.outcome);

describe('dealer sheet cells', () => {
  it('treats the usual blank markers as empty', () => {
    for (const blank of [
      undefined, '', '  ', '-', '--', 'NA', 'n/a', 'N/A', 'Nil', 'none', 'NULL', 'Not listed',
      'NOT AVAILABLE',
    ]) {
      expect(readText(blank), String(blank)).toBeNull();
      expect(readPhones(blank), String(blank)).toEqual({ phones: [], unreadable: [] });
    }
    expect(readText(' Nil Cars ')).toBe('Nil Cars');
  });

  it.each([
    ['096569 55588', '+919656955588'],
    ['+91 97459 97847', '+919745997847'],
    ['0484 7122586', '+914847122586'],
    ['9447333791', '+919447333791'],
    ['9447333791.0', '+919447333791'],
    ['08071 650 278', '+918071650278'],
    ['00919876543210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['+91-0-98765-43210', '+919876543210'],
    ['(+91) 98765 43210', '+919876543210'],
    ['9198765432', '+919198765432'],
    ['+971 50 123 4567', '+971501234567'],
  ])('reads %s', (typed, phone) => {
    expect(readPhones(typed)).toEqual({ phones: [phone], unreadable: [] });
  });

  it.each(['12345', '98765 4321', '9.45E+09', '9.198765432E+09', 'ask at office', '0484712258', '+91 12345'])(
    'does not guess at %s',
    (typed) => {
      expect(readPhones(typed)).toEqual({ phones: [], unreadable: [typed] });
    },
  );

  it('splits several numbers in one cell and drops repeats', () => {
    for (const separator of [' / ', ',', ';', ' & ', '|', '\n', ' or ', ' OR ']) {
      expect(readPhones(`8075344309${separator}8075350759${separator}08075344309`).phones).toEqual([
        '+918075344309',
        '+918075350759',
      ]);
    }
  });

  it('compares stored numbers by their last 10 digits', () => {
    for (const phone of ['+919876543210', '098765 43210', '9876543210', '+91 98765-43210; 0484 2223334']) {
      expect(phoneKey(phone), phone).toBe('9876543210');
    }
    expect(phoneKey(null)).toBeNull();
    expect(phoneKey('')).toBeNull();
  });

  it('knows the Kerala districts and their older names', () => {
    const names: Record<string, string[]> = {
      Thiruvananthapuram: ['THIRUVANANTHAPURAM', 'Trivandrum', 'TVM', 'Thiruvananthapuram District'],
      Kollam: ['quilon', 'Kollam Dist.'],
      Alappuzha: ['Alleppey'],
      Ernakulam: ['Cochin', 'Kochi', 'EKM', 'ernakulam.'],
      Thrissur: ['Trichur'],
      Palakkad: ['Palghat'],
      Kozhikode: ['Calicut', 'Kozhikkode'],
      Wayanad: ['Wynad'],
      Kannur: ['Cannanore'],
      Kasaragod: ['Kasargod'],
    };
    for (const [district, typed] of Object.entries(names)) {
      for (const name of typed) {
        expect(canonicalDistrict(name), name).toBe(district);
      }
    }
    expect(canonicalDistrict('Coimbatore')).toBeNull();
  });

  it.each([
    ['Bypass Rd (opp. UST Global), Kulathoor, Kazhakkoottam', 'Thiruvananthapuram', 'Kazhakkoottam'],
    ['Kunnicode, Kollam', 'Kollam', 'Kunnicode'],
    ['Kollam', 'Kollam', 'Kollam'],
    ['Trivandrum', 'Thiruvananthapuram', 'Thiruvananthapuram'],
    ['Pathadipalam, Edappally, Kochi', 'Ernakulam', 'Kochi'],
    ['Kazhakoottam–Kilimanoor Rd, Chanthavila', 'Thiruvananthapuram', 'Chanthavila'],
    ['Pottayil Ln, Poothole, Thrissur', 'Thrissur', 'Poothole'],
    ['Adimaly, Idukki', 'Idukki', 'Adimaly'],
    ['Kochi', 'Ernakulam', 'Kochi'],
    ['Viyyur, , Thrissur, Kerala 680010', 'Thrissur', 'Viyyur'],
    ['MG Road, Edappally (near mall, 2nd floor)', 'Ernakulam', 'Edappally'],
  ])('takes the place from "%s"', (address, district, locality) => {
    expect(localityFromAddress(address, district)).toBe(locality);
  });
});

describe('dealer sheet rows', () => {
  it('reads rows of the real sheet', () => {
    const { creates, preview } = planImport(REAL_ROWS, []);
    expect(preview.counts).toEqual({ NEW: 4, UPDATE: 0, SAME: 0, DUPLICATE: 0, INVALID: 0 });
    expect(preview.rows.flatMap((result) => result.messages)).toEqual([]);
    const blanks = { email: null, websiteUrl: null, notes: null, sheetData: {} };
    expect(creates).toEqual([
      {
        ...blanks,
        name: 'X Drive Pre Owned Cars LLP',
        district: 'Thiruvananthapuram',
        locality: 'Kazhakkoottam',
        address: 'Bypass Rd (opp. UST Global), Kulathoor, Kazhakkoottam',
        phone: '+919656955588',
        altPhones: [],
        whatsapp: '+919656955588',
      },
      {
        ...blanks,
        name: 'Indus Motors Pre-Owned Cars',
        district: 'Thiruvananthapuram',
        locality: 'Sreekaryam',
        address: 'Chenthi Junction, Pongummoodu, Sreekaryam',
        phone: '+919745997847',
        altPhones: ['+914847122586'],
        whatsapp: null,
        email: 'tvmtvmgr@indusmotor.com',
      },
      {
        ...blanks,
        name: 'VTJ Motors',
        district: 'Pathanamthitta',
        locality: 'Pathanamthitta',
        address: 'Pathanamthitta',
        phone: '+919446636457',
        altPhones: ['+918075344309', '+918075350759'],
        whatsapp: '+919446636457',
      },
      {
        ...blanks,
        name: 'True Value Pathadipalam',
        district: 'Ernakulam',
        locality: 'Kochi',
        address: 'Pathadipalam, Edappally, Kochi',
        phone: '+918071650278',
        altPhones: [],
        whatsapp: null,
      },
    ]);
  });

  it('puts further numbers of the phone cell with the other numbers', () => {
    const { dealer } = normalizeRow(
      row({ phone: '9895166559 / 9895166560', altPhone: '09895166559, 9895166561' }),
    );
    expect(dealer.phone).toBe('+919895166559');
    expect(dealer.altPhones).toEqual(['+919895166560', '+919895166561']);
  });

  it('rejects rows without a name or district', () => {
    const result = (values: Partial<DealerImportRow>) =>
      planImport([row({ phone: '9895166559', ...values })], []).preview.rows[0]!;
    expect(result({ name: 'not listed' })).toMatchObject({
      outcome: 'INVALID',
      name: '',
      messages: ['Dealer name is missing'],
    });
    expect(result({ name: 'X' }).outcome).toBe('INVALID');
    expect(result({ district: ' ' })).toMatchObject({
      outcome: 'INVALID',
      district: null,
      messages: ['District is missing'],
    });
  });

  it('keeps rows with problems and says what to check', () => {
    const messages = (values: Partial<DealerImportRow>) => {
      const normalized = normalizeRow(row({ phone: '9895166559', ...values }));
      expect(normalized.valid).toBe(true);
      return normalized.messages;
    };
    expect(messages({})).toEqual([]);
    expect(messages({ district: ' Coimbatore ' })).toEqual(['Check the district name']);
    expect(messages({ phone: '98951 665', email: 'a@b.com' })).toEqual([
      'Could not read the phone number "98951 665"',
    ]);
    expect(messages({ email: 'not an email' })).toEqual([
      'Could not read the email "not an email"',
    ]);
    expect(messages({ phone: 'nil' })).toEqual(['No phone number or email']);
    expect(messages({ phone: 'nil', altPhone: '9895166559' })).toEqual([]);
    expect(messages({ name: 'x'.repeat(200) })).toEqual(['Name was too long and has been shortened']);
  });

  it('cleans emails and websites', () => {
    const read = (values: Partial<DealerImportRow>) => normalizeRow(row(values)).dealer;
    expect(read({ email: ' TVM@IndusMotor.com ' }).email).toBe('tvm@indusmotor.com');
    expect(read({ websiteUrl: 'www.metrocars.in/stock' }).websiteUrl).toBe(
      'https://www.metrocars.in/stock',
    );
    expect(read({ websiteUrl: 'http://metrocars.in' }).websiteUrl).toBe('http://metrocars.in');
    for (const bad of ['javascript:alert(1)', 'ftp://metrocars.in', 'mailto:a@b.com', 'yes']) {
      expect(read({ websiteUrl: bad }).websiteUrl, bad).toBeNull();
    }
  });

  it('keeps unmatched columns as text', () => {
    const { dealer } = normalizeRow(row({ extra: { ' Cars in stock ': '40', GST: 'n/a', '': 'x' } }));
    expect(dealer.sheetData).toEqual({ 'Cars in stock': '40' });
  });
});

describe('dealer import plan', () => {
  it('matches the main number in any stored format and only fills blanks', () => {
    const existing = stored({
      phone: '098951 66559',
      altPhones: ['0484 7122586'],
      email: 'old@metro.in',
      sheetData: { Stock: '10' },
    });
    const { updates, preview } = planImport(
      [
        row({
          name: 'Metro Cars Kochi',
          address: 'Edappally, Kochi',
          phone: '9895166559',
          altPhone: '04847122586 / 9895166560',
          whatsapp: '9895166559',
          email: 'new@metro.in',
          extra: { Stock: '40', Owner: 'Raju' },
        }),
      ],
      [existing],
    );
    expect(preview.rows[0]!.outcome).toBe('UPDATE');
    expect(updates[0]!.merged).toMatchObject({
      name: 'Metro Cars',
      address: 'Kochi',
      phone: '098951 66559',
      altPhones: ['0484 7122586', '+919895166560'],
      whatsapp: '+919895166559',
      email: 'old@metro.in',
      sheetData: { Stock: '10', Owner: 'Raju' },
    });
    expect(updates[0]!.filled).toEqual(['WhatsApp number', 'other phone numbers', 'Owner']);
  });

  it('calls a row with nothing to add the same', () => {
    expect(outcomes([row({ phone: '9895166559', address: 'Kochi' })], [stored({})])).toEqual(['SAME']);
  });

  it('matches by name and place when the row has no number', () => {
    const existing = [stored({})];
    expect(outcomes([row({ name: 'METRO  cars', district: 'EKM', address: 'kochi' })], existing)).toEqual([
      'SAME',
    ]);
    expect(outcomes([row({ address: 'Aluva' })], existing)).toEqual(['NEW']);
  });

  it('adds the number when a dealer without one comes back in a corrected sheet', () => {
    const rows = [
      row({ rowNumber: 2, address: 'Kochi', phone: '9895166559' }),
      row({ rowNumber: 3, address: 'Kochi', phone: '9895166560' }),
    ];
    const { updates, creates } = planImport(rows, [stored({ phone: null })]);
    expect(updates.map(({ merged, filled }) => [merged.phone, filled])).toEqual([
      ['+919895166559', ['phone number']],
    ]);
    expect(creates.map(({ phone }) => phone)).toEqual(['+919895166560']);
  });

  it('does not match on other numbers, because branches share the head office', () => {
    const existing = [stored({ altPhones: ['+914847122586'] })];
    expect(
      outcomes(
        [
          row({ name: 'Indus Aluva', phone: '9745997847', altPhone: '0484 7122586' }),
          row({ name: 'Indus Anayara', phone: '9745997864', altPhone: '0484 7122586' }),
          row({ name: 'Head office', phone: '0484 7122586' }),
        ],
        existing,
      ),
    ).toEqual(['NEW', 'NEW', 'NEW']);
  });

  it('finds repeats inside the sheet and names the earlier row', () => {
    const { preview } = planImport(
      [
        row({ rowNumber: 2, phone: '9895166559', address: 'Kochi' }),
        row({ rowNumber: 3, phone: '098951 66559', name: 'Metro' }),
        row({ rowNumber: 4, address: 'Kochi' }),
        row({ rowNumber: 5, phone: '9895166560', address: 'Kochi' }),
      ],
      [],
    );
    expect(preview.rows.map(({ outcome, messages }) => [outcome, messages[0]])).toEqual([
      ['NEW', undefined],
      ['DUPLICATE', 'Same dealer as row 2'],
      ['DUPLICATE', 'Same dealer as row 2'],
      ['NEW', undefined],
    ]);
  });

  it('updates a stored dealer once, even when two rows lead to it', () => {
    const rows = [
      row({ rowNumber: 2, name: 'Metro', phone: '9895166559', whatsapp: '9895166559' }),
      row({ rowNumber: 3, address: 'Kochi', email: 'a@metro.in' }),
    ];
    const { updates, preview } = planImport(rows, [stored({})]);
    expect(updates).toHaveLength(1);
    expect(preview.rows[1]).toMatchObject({
      outcome: 'DUPLICATE',
      messages: ['Same dealer as row 2'],
    });
  });

  it('takes a map find into the list even when there is nothing to fill', () => {
    const rows = [row({ phone: '9895166559', address: 'Kochi' })];
    expect(outcomes(rows, [stored({ source: 'OSM' })])).toEqual(['UPDATE']);
  });
});

describe('dealer portal helpers', () => {
  it('ends the day at midnight in India', () => {
    expect(endOfTodayInIndia(new Date('2027-01-02T18:29:59.000Z')).toISOString()).toBe(
      '2027-01-02T18:30:00.000Z',
    );
    expect(endOfTodayInIndia(new Date('2027-01-02T18:30:00.000Z')).toISOString()).toBe(
      '2027-01-03T18:30:00.000Z',
    );
  });

  it('writes file names safely into the download header', () => {
    expect(contentDisposition('Stock list.pdf', true)).toBe(
      `inline; filename="Stock list.pdf"; filename*=UTF-8''Stock%20list.pdf`,
    );
    const header = contentDisposition('കാർ "a"\r\nX: (1)\uD800.pdf', false);
    expect(header).toMatch(/^attachment; filename="[\x20-\x7e]+"; filename\*=UTF-8''[\w%.~-]+$/);
    expect(header).toContain('%22a%22%0D%0AX%3A%20%281%29_.pdf');
  });
});
