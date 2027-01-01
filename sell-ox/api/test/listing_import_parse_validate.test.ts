import {
  CategorySchemaDtoSchema,
  LISTING_IMPORT_MAX_ROWS,
  ListingImportIssueSchema,
  ListingImportRowSchema,
  type ListingImportRow,
} from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import {
  findPhoneNumbers,
  normalizePhoneE164,
  parseImportContent,
  type ParsedImportRow,
} from '../src/modules/imports/parse.js';
import {
  validateImportRow,
  type ImportValidationContext,
} from '../src/modules/imports/validate.js';
import { ApiHttpError } from '../src/plugins/error-handler.js';

function parseAll(format: 'CSV' | 'JSON' | 'PASTE', content: string): ParsedImportRow[] {
  const rows = parseImportContent(format, content);
  for (const parsed of rows) {
    expect(ListingImportRowSchema.parse(parsed.row)).toEqual(parsed.row);
    parsed.parseIssues.forEach((issue) => ListingImportIssueSchema.parse(issue));
  }
  return rows;
}

function parseOne(format: 'CSV' | 'JSON' | 'PASTE', content: string): ParsedImportRow {
  const rows = parseAll(format, content);
  expect(rows).toHaveLength(1);
  return rows[0]!;
}

const jsonRow = (ad: Record<string, unknown>) => parseOne('JSON', JSON.stringify([ad]));
const codes = (parsed: ParsedImportRow) => parsed.parseIssues.map((i) => `${i.field}:${i.code}`);

function expectUnusable(format: 'CSV' | 'JSON' | 'PASTE', content: string): void {
  let caught: unknown;
  try {
    parseImportContent(format, content);
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(ApiHttpError);
  expect(caught).toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
}

describe('parseImportContent: CSV', () => {
  it('reads a full dealer row with aliases, quotes, BOM and CRLF', () => {
    const csv =
      '\uFEFFSKU,Category,TYPE,Title,Description,Price (Rs),Negotiable,Condition,Area,Lat,Lng,Seller Phone,Link,attr.brand,attr.km_driven,attr.road_access\r\n' +
      'C-1,Motors.Car,For Sale,"Maruti Swift, VXI","Single owner.\r\nSays ""as new""","5,45,000",no,Used - Good,Palayam,8.5,76.95,098470 12345,https://dealer.example/c1,Maruti,"45,000",TRUE\r\n\r\n';
    const parsed = parseOne('CSV', csv);
    expect(parsed).toEqual({
      rowNumber: 1,
      sellerPhone: '+919847012345',
      parseIssues: [],
      row: {
        externalRef: 'C-1',
        sourceUrl: 'https://dealer.example/c1',
        categoryKey: 'motors.car',
        listingType: 'SALE',
        title: 'Maruti Swift, VXI',
        description: 'Single owner.\nSays "as new"',
        priceInr: 545000,
        negotiable: false,
        condition: 'GOOD',
        attributes: { brand: 'Maruti', km_driven: 45000, road_access: true },
        locality: 'Palayam',
        lat: 8.5,
        lng: 76.95,
      },
    });
  });

  it('reports bad values per row and keeps the other rows', () => {
    const rows = parseAll(
      'CSV',
      'title,price,condition,negotiable,type,lat,phone,url\n' +
        'Bad row,call me,shiny,perhaps,auction,north,12345,javascript:alert(1)\n' +
        'Good row,2L,new,yes,sale,8.5,+91 98470-12345,http://a.example/x',
    );
    expect(codes(rows[0]!)).toEqual([
      'listingType:INVALID_LISTING_TYPE',
      'priceInr:INVALID_PRICE',
      'negotiable:INVALID_NEGOTIABLE',
      'condition:INVALID_CONDITION',
      'lat:INVALID_COORDINATE',
      'sourceUrl:INVALID_SOURCE_URL',
      'sellerPhone:INVALID_PHONE',
    ]);
    expect(
      rows[0]!.parseIssues.filter((i) => i.severity === 'WARNING').map((i) => i.field),
    ).toEqual(['sourceUrl']);
    expect(rows[0]!.row).toMatchObject({
      priceInr: null,
      condition: null,
      lat: null,
      sourceUrl: null,
    });
    expect(rows[0]!.sellerPhone).toBeNull();
    expect(rows[1]!.parseIssues).toEqual([]);
    expect(rows[1]!.row.priceInr).toBe(200000);
  });

  it('flags shifted columns, an unclosed quote and ignored columns', () => {
    expect(codes(parseOne('CSV', 'title,price,area\nSwift,5,45,000,Kochi'))).toContain(
      'row:TOO_MANY_COLUMNS',
    );
    expect(codes(parseOne('CSV', 'title,price\n"Swift,5000\nAlto,6000'))).toEqual([
      'row:UNCLOSED_QUOTE',
    ]);
    const rows = parseAll('CSV', 'title,price,Colour\nSwift,5000,Red\nAlto,6000,Blue');
    expect(codes(rows[0]!)).toEqual(['row:UNKNOWN_COLUMNS']);
    expect(rows[1]!.parseIssues).toEqual([]);
  });

  it('keeps an inch mark inside an unquoted cell', () => {
    expect(parseOne('CSV', 'title,price\nTV 42" LED,9000').row.title).toBe('TV 42" LED');
  });

  it('rejects unusable input as a whole', () => {
    expectUnusable('CSV', ' \n ');
    expectUnusable('CSV', 'title,price\n,\n');
    expectUnusable('CSV', 'Swift,545000\nAlto,200000');
    const rows = (count: number) =>
      `title\n${Array.from({ length: count }, (_, i) => `Ad ${i}`).join('\n')}`;
    expect(parseAll('CSV', rows(LISTING_IMPORT_MAX_ROWS)).at(-1)?.rowNumber).toBe(200);
    expectUnusable('CSV', rows(LISTING_IMPORT_MAX_ROWS + 1));
  });
});

describe('parseImportContent: attributes', () => {
  it('coerces numbers and booleans but keeps text fields and unsafe numbers as text', () => {
    const { row } = jsonRow({
      title: 'x',
      attributes: {
        year: '2018',
        engine: '1.5',
        bill_available: 'False',
        model: 3310,
        isbn: '9780306406157',
        code: '007',
        serial: '99999999999999999999',
        tags: ['a', 'b'],
        empty: '',
        none: null,
      },
    });
    expect(row.attributes).toEqual({
      year: 2018,
      engine: 1.5,
      bill_available: false,
      model: '3310',
      isbn: '9780306406157',
      code: '007',
      serial: '99999999999999999999',
      tags: ['a', 'b'],
    });
  });

  it('never pollutes object prototypes', () => {
    const json = parseOne(
      'JSON',
      '[{"title":"x","__proto__":{"hacked":1},"attributes":{"__proto__":{"hacked":1},"constructor":"y","fuel":"petrol"}}]',
    );
    const csv = parseOne('CSV', 'title,attr.__proto__,attr.Bad Key,constructor\nx,1,2,3');
    expect(json.row.attributes).toEqual({ fuel: 'petrol' });
    expect(csv.row.attributes).toEqual({});
    expect(codes(csv)).toEqual(
      expect.arrayContaining(['attributes:INVALID_ATTRIBUTE_KEY', 'row:UNKNOWN_COLUMNS']),
    );
    expect(({} as Record<string, unknown>)['hacked']).toBeUndefined();
    expect(Object.getPrototypeOf(json.row.attributes)).toBe(Object.prototype);
  });

  it('reports nested attribute values', () => {
    expect(codes(jsonRow({ title: 'x', attributes: { size: { w: 1 } } }))).toEqual([
      'attributes.size:INVALID_VALUE',
    ]);
  });
});

describe('parseImportContent: JSON', () => {
  it('accepts a list or an items object, with text or number prices', () => {
    const rows = parseAll(
      'JSON',
      JSON.stringify({
        items: [
          {
            externalRef: 7,
            title: 'A',
            priceInr: '5.45 Lakh',
            sellerPhone: 9847012345,
            negotiable: false,
          },
          { title: 'B', priceInr: 1200.6, lat: 8.5, lng: 76.9, condition: 'LIKE_NEW' },
        ],
      }),
    );
    expect(rows[0]!.row).toMatchObject({ externalRef: '7', priceInr: 545000, negotiable: false });
    expect(rows[0]!.sellerPhone).toBe('+919847012345');
    expect(rows[1]!.row).toMatchObject({
      priceInr: 1201,
      lat: 8.5,
      lng: 76.9,
      condition: 'LIKE_NEW',
    });
  });

  it('turns bad entries into issues and bad documents into errors', () => {
    const rows = parseAll('JSON', '[5, {"title": {"en": "x"}}, {"title": "fine"}]');
    expect(codes(rows[0]!)).toEqual(['row:INVALID_ROW']);
    expect(codes(rows[1]!)).toEqual(['title:INVALID_VALUE']);
    expect(codes(rows[2]!)).toEqual([]);
    for (const content of ['{"title":', '[]', '{"title":"x"}', '"text"', 'null']) {
      expectUnusable('JSON', content);
    }
  });

  it('clips long text and removes characters the database cannot store', () => {
    const parsed = jsonRow({
      externalRef: 'r'.repeat(300),
      title: `${'t'.repeat(199)}😀`,
      description: 'd'.repeat(6000),
      locality: 'l'.repeat(130),
      category: 'c'.repeat(90),
    });
    expect(parsed.row.title).toBe('t'.repeat(199));
    expect(parsed.row.description).toHaveLength(5000);
    expect(codes(parsed).filter((code) => code.endsWith(':TOO_LONG'))).toHaveLength(5);
    expect(jsonRow({ title: 'a\u0000b\ud800c' }).row.title).toBe('abc');
  });
});

describe('parseImportContent: prices, types and conditions', () => {
  it.each([
    ['₹12,50,000', 1250000],
    ['Rs. 5,45,000/-', 545000],
    ['INR 9000 only', 9000],
    ['1.2 Cr', 12000000],
    ['12,5 lakh', 12500000],
    ['15k', 15000],
    ['₹15,000 per month', 15000],
    ['5 lakh negotiable', 500000],
    ['0', 0],
  ])('reads %s', (raw, expected) => {
    const parsed = jsonRow({ title: 'x', price: raw });
    expect(parsed.row.priceInr).toBe(expected);
    expect(parsed.parseIssues).toEqual([]);
  });

  it.each([
    'ask',
    '-500',
    '5-6 lakh',
    '5 lakh 45 thousand',
    '850000 2018',
    '0.2',
    '300 crore',
    '1e5',
  ])('refuses %s instead of guessing', (raw) => {
    const parsed = jsonRow({ title: 'x', price: raw });
    expect(parsed.row.priceInr).toBeNull();
    expect(codes(parsed)).toEqual(['priceInr:INVALID_PRICE']);
  });

  it('leaves a blank price empty without an issue', () => {
    expect(jsonRow({ title: 'x', price: ' ' })).toMatchObject({
      row: { priceInr: null },
      parseIssues: [],
    });
  });

  it('treats free categories as giveaways with price 0', () => {
    const parsed = jsonRow({ title: 'Old sofa', category: 'free.furniture', price: 500 });
    expect(parsed.row).toMatchObject({ listingType: 'GIVEAWAY', priceInr: 0 });
    expect(parsed.parseIssues).toMatchObject([
      { code: 'GIVEAWAY_PRICE_IGNORED', severity: 'WARNING' },
    ]);
    expect(jsonRow({ title: 'x', category: 'free.furniture' }).row.priceInr).toBe(0);
  });

  it.each([
    ['Brand New', 'NEW'],
    ['like new', 'LIKE_NEW'],
    ['Used - Like New', 'LIKE_NEW'],
    ['LIKE_NEW', 'LIKE_NEW'],
    ['used - good', 'GOOD'],
    ['Used – fair', 'FAIR'],
    ['For parts or not working', 'FOR_PARTS'],
    ['N/A', null],
  ])('reads condition %s', (raw, expected) => {
    expect(jsonRow({ title: 'x', condition: raw })).toMatchObject({
      row: { condition: expected },
      parseIssues: [],
    });
  });

  it('does not store a phone number in an issue message', () => {
    const parsed = jsonRow({ title: 'x', price: 'call 98470 12345' });
    expect(parsed.parseIssues[0]?.message).toContain('[phone]');
    expect(parsed.parseIssues[0]?.message).not.toContain('98470');
  });
});

describe('phone numbers', () => {
  it.each([
    ['9847012345', '+919847012345'],
    ['09847012345', '+919847012345'],
    ['919847012345', '+919847012345'],
    ['+91 98470-12345', '+919847012345'],
    ['(+91) 98470 12345', '+919847012345'],
    ['0091 9847012345', '+919847012345'],
    ['+971 50 123 4567', '+971501234567'],
    ['5847012345', null],
    ['98470', null],
    ['+91 98470', null],
    ['9.84701E+09', null],
    ['9847012345 / 9895012345', null],
  ])('normalises %s', (raw, expected) => {
    expect(normalizePhoneE164(raw)).toBe(expected);
  });

  it.each([
    'Call 9847012345',
    'call 98470 12345 now',
    '9847-012-345',
    '9 8 4 7 0 1 2 3 4 5',
    '+91 98470 12345',
    'Model 2018 9847012345',
    'Dubai +971 50 123 4567',
    'Office 0471-2345678',
  ])('finds the number in "%s"', (text) => {
    expect(findPhoneNumbers(text)).toHaveLength(1);
  });

  it.each([
    '₹12,50,000',
    'Sony WH-1000XM5 headphones',
    '2018 model, 65000 km, 1 owner',
    'Price 850000 2018 model',
    'Budget 65000-75000',
    'Driven 98000 45210 km',
    'Bought 12-08-2019, warranty till 12-08-2027',
    'ISBN 978-81-203-4567-8',
    'IMEI 356938035643809',
    'Plot of 1200 sqft, 5 cent, 8.5 lakh per cent',
  ])('finds nothing in "%s"', (text) => {
    expect(findPhoneNumbers(text)).toEqual([]);
  });
});

describe('parseImportContent: references', () => {
  it('gives the same ad the same reference on every import', () => {
    const ref = (ad: Record<string, unknown>) => jsonRow(ad).row.externalRef;
    const url = 'https://www.facebook.com/marketplace/item/123/';
    expect(ref({ title: 'A', url })).toBe(
      ref({ title: 'Edited', url: `${url}?ref=search&fbclid=z#top` }),
    );
    expect(ref({ url: 'https://a.example/i?id=1' })).not.toBe(
      ref({ url: 'https://a.example/i?id=2' }),
    );

    const ad = { title: 'Maruti Swift', category: 'motors.car', phone: '9847012345' };
    expect(ref(ad)).toBe(
      ref({ ...ad, title: ' maruti  SWIFT ', phone: '+91 98470 12345', price: 5 }),
    );
    expect(ref(ad)).not.toBe(ref({ ...ad, phone: '9847012346' }));
    expect(ref(ad).length).toBeLessThan(30);
  });
});

describe('parseImportContent: PASTE', () => {
  it('reads a plain ad: title, price line, description and phone', () => {
    const parsed = parseOne(
      'PASTE',
      'Maruti Swift VXI 2018\n₹5,45,000\n\nSingle owner, 45,000 km.\nCall me on 98470 12345\nFull insurance',
    );
    expect(parsed.row).toMatchObject({
      title: 'Maruti Swift VXI 2018',
      priceInr: 545000,
      description: 'Single owner, 45,000 km.\n\nFull insurance',
      listingType: 'SALE',
      negotiable: true,
    });
    expect(parsed.sellerPhone).toBe('+919847012345');
    expect(parsed.parseIssues).toEqual([]);
  });

  it('reads key: value lines and several ads', () => {
    const rows = parseAll(
      'PASTE',
      'Category: motors.car\nTitle: Swift VXI 9847012345\nPrice: 5.45 lakh\nCondition: Used - good\nattr.fuel: petrol\nLink: https://fb.example/1\nPhone: 9895012345\nDescription: Neat car\nNo repaint\n' +
        '-----\n\nGodrej fridge\n9000\nWorks well\n---\n \n',
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]!.row).toMatchObject({
      categoryKey: 'motors.car',
      title: 'Swift VXI',
      priceInr: 545000,
      condition: 'GOOD',
      attributes: { fuel: 'petrol' },
      sourceUrl: 'https://fb.example/1',
      description: 'Neat car\nNo repaint',
    });
    expect(rows[0]!.sellerPhone).toBe('+919895012345');
    expect(codes(rows[0]!)).toEqual(['sellerPhone:OTHER_PHONE_REMOVED']);
    expect(rows[1]!.row).toMatchObject({
      title: 'Godrej fridge',
      priceInr: 9000,
      description: 'Works well',
    });
  });

  it('takes a price from inside a sentence without deleting the sentence', () => {
    const { row } = parseOne(
      'PASTE',
      'iPhone 13 - ₹45,000\nDeposit Rs 500 is not needed\nBox available',
    );
    expect(row).toMatchObject({
      title: 'iPhone 13 - ₹45,000',
      priceInr: 45000,
      description: 'Deposit Rs 500 is not needed\nBox available',
    });
    expect(parseOne('PASTE', 'Swift\nAsking 5.45 lakh, fixed').row).toMatchObject({
      priceInr: 545000,
      negotiable: false,
    });
    expect(
      parseOne('PASTE', '2BHK flat\nType: Rent\nRent Rs 18,000/month, deposit Rs 50,000').row,
    ).toMatchObject({ listingType: 'RENT', priceInr: 18000 });
  });

  it('does not mistake distances, years, sizes or ranges for a price or place', () => {
    const { row } = parseOne(
      'PASTE',
      'Innova Crysta\n2018\nDriven 1.2 lakh km\nArea: 1200 sqft\nExpecting 12-13 lakh',
    );
    expect(row.priceInr).toBeNull();
    expect(row.locality).toBeNull();
    expect(row.description).toContain('Area: 1200 sqft');
  });

  it('rejects text with no ads', () => {
    expectUnusable('PASTE', '\n---\n \n-----\n');
  });

  it('warns when the pasted text has a second phone number', () => {
    const parsed = parseOne('PASTE', 'Swift VXI\nCall 98470 12345 or 0471-2345678, evenings');
    expect(parsed.sellerPhone).toBe('+919847012345');
    expect(parsed.row.description).toBe('evenings');
    expect(codes(parsed)).toEqual(['sellerPhone:OTHER_PHONE_REMOVED']);
  });

  it('stays fast on large repetitive input', () => {
    const started = performance.now();
    for (const piece of [
      '9 ',
      '1,',
      'call on ',
      '- ',
      'a.',
      'a-',
      '₹1',
      '98470 12345 ',
      '"a',
      '(  ',
      'rs ',
    ]) {
      const text = piece.repeat(Math.floor(200_000 / piece.length));
      const [pasted] = parseAll('PASTE', text);
      parseAll('CSV', `title,price\n${text.replaceAll(',', ';')}`);
      validateImportRow(pasted!.row, baseCtx);
    }
    expect(performance.now() - started).toBeLessThan(15_000);
  }, 60_000);
});

// ---------------------------------------------------------------------------

const carSchema = CategorySchemaDtoSchema.parse({
  categoryKey: 'motors.car',
  modeKey: 'motors',
  schemaVersion: 1,
  name: { en: 'Cars', ml: 'കാറുകൾ' },
  allowedListingTypes: ['SALE'],
  requiresCondition: true,
  fields: [
    { key: 'brand', type: 'string', label: { en: 'Brand', ml: 'ബ്രാൻഡ്' }, requiredForPublish: true },
    {
      key: 'year',
      type: 'integer',
      label: { en: 'Year', ml: 'വർഷം' },
      requiredForPublish: true,
      validation: { min: 1980, max: 2030 },
    },
    {
      key: 'fuel',
      type: 'enum',
      label: { en: 'Fuel', ml: 'ഇന്ധനം' },
      options: [
        { value: 'petrol', label: { en: 'Petrol', ml: 'പെട്രോൾ' } },
        { value: 'diesel', label: { en: 'Diesel', ml: 'ഡീസൽ' } },
      ],
    },
  ],
});
const houseSchema = CategorySchemaDtoSchema.parse({
  ...carSchema,
  categoryKey: 'real_estate.house',
  modeKey: 'real_estate',
  allowedListingTypes: ['SALE', 'RENT'],
  requiresCondition: false,
  fields: [],
});
const dogSchema = CategorySchemaDtoSchema.parse({
  ...carSchema,
  categoryKey: 'pets.dogs',
  modeKey: 'pets',
  requiresCondition: false,
  fields: [
    {
      key: 'age_weeks',
      type: 'integer',
      label: { en: 'Age in weeks', ml: 'പ്രായം' },
      requiredForPublish: true,
      validation: { min: 8 },
    },
  ],
});

const baseRow: ListingImportRow = {
  externalRef: 'C-1',
  sourceUrl: null,
  categoryKey: 'motors.car',
  listingType: 'SALE',
  title: 'Maruti Swift VXI 2018',
  description: 'Single owner car with full service history, 45,000 km.',
  priceInr: 545000,
  negotiable: true,
  condition: 'GOOD',
  attributes: { brand: 'Maruti', year: 2018, fuel: 'petrol' },
  locality: 'Palayam',
  lat: null,
  lng: null,
};
const categoryOf = (schema: typeof carSchema, enabled = true) => ({
  key: schema.categoryKey,
  modeKey: schema.modeKey,
  enabled,
  schema,
});
const baseCtx: ImportValidationContext = {
  category: categoryOf(carSchema),
  location: { lat: 8.5, lng: 76.95 },
  sellerState: 'OK',
  duplicateRefInBatch: false,
  similarListingExists: false,
  medianPriceInr: 500000,
};

function check(row: Partial<ListingImportRow> = {}, ctx: Partial<ImportValidationContext> = {}) {
  const issues = validateImportRow({ ...baseRow, ...row }, { ...baseCtx, ...ctx });
  issues.forEach((issue) => ListingImportIssueSchema.parse(issue));
  return issues.map((issue) => `${issue.severity} ${issue.field} ${issue.code}`);
}

describe('validateImportRow', () => {
  it('passes a complete row', () => {
    expect(check()).toEqual([]);
  });

  it.each(['MISSING_PHONE', 'NO_ACCOUNT', 'NOT_VERIFIED', 'INACTIVE'] as const)(
    'blocks seller state %s',
    (sellerState) => {
      expect(check({}, { sellerState })).toEqual([`ERROR sellerPhone SELLER_${sellerState}`]);
    },
  );

  it('checks the category', () => {
    expect(check({ categoryKey: 'motors.boat' }, { category: null })).toEqual([
      'ERROR categoryKey CATEGORY_UNKNOWN',
    ]);
    expect(check({ categoryKey: '', priceInr: null }, { category: null })).toEqual([
      'ERROR categoryKey CATEGORY_REQUIRED',
      'ERROR priceInr PRICE_REQUIRED',
    ]);
    expect(check({}, { category: categoryOf(carSchema, false) })).toEqual([
      'ERROR categoryKey CATEGORY_DISABLED',
    ]);
  });

  it('checks attributes against the schema, once per problem', () => {
    expect(check({ attributes: { year: 1900, fuel: 'steam', sunroof: true } })).toEqual([
      'ERROR attributes.brand REQUIRED',
      'ERROR attributes.year TOO_SMALL',
      'ERROR attributes.fuel INVALID_ENUM',
      'WARNING attributes.sunroof UNKNOWN_ATTRIBUTE',
    ]);
    const [issue] = validateImportRow(
      { ...baseRow, attributes: { brand: 'M', year: 1900 } },
      baseCtx,
    );
    expect(issue?.message).toBe('"Year" (year) must be at least 1980 and at most 2030.');
  });

  it('checks price, condition and type rules', () => {
    expect(check({ priceInr: null })).toEqual(['ERROR priceInr PRICE_REQUIRED']);
    expect(check({ priceInr: 0 })).toEqual(['ERROR priceInr PRICE_REQUIRED']);
    expect(check({ condition: null })).toEqual(['ERROR condition REQUIRED']);
    expect(check({ listingType: 'RENT' })).toEqual(['ERROR listingType INVALID_LISTING_TYPE']);

    const category = categoryOf(houseSchema);
    const house = { categoryKey: 'real_estate.house', attributes: {}, condition: null };
    expect(check({ ...house, listingType: 'RENT' }, { category })).toEqual([]);
    expect(check({ ...house, condition: 'GOOD' }, { category })).toEqual([
      'ERROR condition MUST_BE_NULL',
    ]);
    const rentable = categoryOf({ ...carSchema, allowedListingTypes: ['SALE', 'RENT'] });
    expect(check({ listingType: 'RENT' }, { category: rentable })).toEqual([
      'ERROR listingType RENT_RESTRICTED_TO_REAL_ESTATE',
    ]);
  });

  it('checks text length and language at the edges', () => {
    expect(check({ title: '1234567', description: 'x'.repeat(19) })).toEqual([
      'ERROR title TOO_SHORT',
      'ERROR description TOO_SHORT',
    ]);
    expect(check({ title: '12345678', description: 'x'.repeat(20) })).toEqual([]);
    expect(check({ title: 'x'.repeat(121), description: 'x'.repeat(4001) })).toEqual([
      'ERROR title TOO_LONG',
      'ERROR description TOO_LONG',
    ]);
    expect(check({ title: 'മാരുതി സ്വിഫ്റ്റ് 2018' })).toEqual(['ERROR title ENGLISH_ONLY']);
  });

  it('checks the location', () => {
    expect(check({}, { location: null })).toEqual(['ERROR locality LOCALITY_UNKNOWN']);
    expect(check({ locality: null }, { location: null })).toEqual([
      'ERROR locality LOCATION_REQUIRED',
    ]);
    expect(check({ locality: null, lat: 8.5 }, { location: null })).toEqual([
      'ERROR lng LOCATION_INCOMPLETE',
    ]);
    expect(check({}, { location: { lat: 76.95, lng: 8.5 } })).toEqual([
      'ERROR lat LOCATION_OUTSIDE_INDIA',
    ]);
    expect(check({}, { location: { lat: 6.0, lng: 97.6 } })).toEqual([]);
  });

  it.each([
    ['Call 98470-12345 for this lovely car', 'CONTACT_PHONE'],
    ['Write to ravi.k@gmail.com for this car', 'CONTACT_EMAIL'],
    ['Write to ravi at gmail dot com for this car', 'CONTACT_EMAIL'],
    ['More photos at https://dealer.example/1', 'CONTACT_LINK'],
    ['More photos on www.dealer.example today', 'CONTACT_LINK'],
    ['Chat with me on wa.me/919847 about it', 'CONTACT_LINK'],
    ['See the full ad on olx.in for details', 'CONTACT_LINK'],
    ['Visit our site: bestcars.in', 'CONTACT_LINK'],
  ])('finds contact details in "%s"', (text, code) => {
    expect(check({ description: text })).toEqual([`ERROR description ${code}`]);
    expect(check({ title: text })).toEqual([`ERROR title ${code}`]);
  });

  it.each([
    'Price ₹12,50,000, driven 45,000 km, 2018 model',
    'Sony WH-1000XM5 headphones, bought 12-08-2023',
    'Selling @ 5.45 lakh, final price',
    'Neat and clean condition.In Kochi for viewing',
    'Engine 1.5L, 103.5 bhp, mileage 21.2 kmpl',
    'Prestige Rs.45000/- paid for new tyres in 2022',
  ])('does not flag "%s"', (text) => {
    expect(check({ description: text })).toEqual([]);
  });

  it('blocks prohibited items, including in attributes', () => {
    expect(check({ title: 'Old hunting rifle' })).toEqual([
      'ERROR title PROHIBITED_WEAPONS_EXPLOSIVES',
    ]);
    expect(check({ attributes: { ...baseRow.attributes, brand: 'First copy' } })).toEqual([
      'ERROR description PROHIBITED_COUNTERFEIT_PIRATED',
    ]);
    expect(check({ description: 'Kids toy gun, water gun and glue gun set' })).toEqual([]);
  });

  it('applies pet and wildlife rules without repeating them', () => {
    const category = categoryOf(dogSchema);
    const dog = {
      categoryKey: 'pets.dogs',
      title: 'Labrador puppy',
      description: 'Healthy and playful Labrador looking for a home.',
      condition: null,
    };
    expect(check({ ...dog, attributes: { age_weeks: 12 } }, { category })).toEqual([]);
    expect(check({ ...dog, attributes: { age_weeks: 5 } }, { category })).toEqual([
      'ERROR attributes.age_weeks UNDERAGE_PET_UNWEANED',
    ]);
    expect(check({ title: 'Star tortoise pair for sale' })).toEqual([
      'ERROR categoryKey WPA_PROTECTED_SPECIES',
    ]);
  });

  it('reports duplicates and similar ads', () => {
    expect(check({}, { duplicateRefInBatch: true, similarListingExists: true })).toEqual([
      'ERROR externalRef DUPLICATE_REF',
      'WARNING title SIMILAR_LISTING',
    ]);
  });

  it('warns only when the price is outside 40% to 250% of the median', () => {
    const medianPriceInr = 1000;
    expect(check({ priceInr: 400 }, { medianPriceInr })).toEqual([]);
    expect(check({ priceInr: 2500 }, { medianPriceInr })).toEqual([]);
    expect(check({ priceInr: 399 }, { medianPriceInr })).toEqual([
      'WARNING priceInr PRICE_FAR_BELOW_MEDIAN',
    ]);
    expect(check({ priceInr: 2501 }, { medianPriceInr })).toEqual([
      'WARNING priceInr PRICE_FAR_ABOVE_MEDIAN',
    ]);
    expect(check({ priceInr: 1 }, { medianPriceInr: null })).toEqual([]);
  });
});
