import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@sellox/db';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import {
  detectInputFormat,
  normalizeDisorderedCatalogWithAi,
} from '../src/modules/partners/aiCatalogNormalizer.js';
import {
  assertAllowedFirstPartyCatalogUrl,
  computeVehicleHash,
  extractVehiclesFromJsonLdHtml,
  isAllowedByRobotsTxt,
  normalizeGoogleSheetCsvUrl,
  parseVehicleCsv,
  parseWhatsappCarBroadcast,
} from '../src/modules/partners/catalogIngestion.js';
import {
  createGuardedCatalogFetch,
  runDueCatalogSyncs,
} from '../src/modules/partners/catalogSync.js';
import {
  KERALA_DISTRICT_BBOXES,
  OVERPASS_FALLBACK_URL,
  OVERPASS_PRIMARY_URL,
  OVERPASS_USER_AGENT,
  buildOverpassDealerQuery,
  discoverShowroomsViaOverpass,
  parseOverpassElements,
} from '../src/modules/partners/overpassDiscovery.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const DEALER_USER_ID = '00000000-0000-4000-8000-000000000101';
const OTHER_USER_ID = '00000000-0000-4000-8000-000000000102';
const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000999';

interface StoredDealerLead {
  id: string;
  district: string;
  state: string;
  name: string;
  locality: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  altPhones: string[];
  websiteUrl: string | null;
  source: string;
  externalRef: string;
  stage: string;
  linkedUserId: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredCatalogSource {
  id: string;
  dealerUserId: string;
  dealerLeadId: string | null;
  name: string;
  sourceType: string;
  sourceUrl: string | null;
  consentAcceptedAt: Date;
  consentIp: string | null;
  syncIntervalHours: number;
  lastSyncedAt: Date | null;
  lastSyncStatus: string | null;
  lastSyncSummary: unknown;
  activeCarsCount: number;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredCatalogItemMap {
  id: string;
  sourceId: string;
  externalSku: string;
  listingId: string;
  lastHash: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredListing {
  id: string;
  publicCode: string;
  sellerId: string;
  modeKey: string;
  categoryKey: string;
  localityName: string;
  district: string;
  listingType: string;
  status: string;
  title: string;
  description: string;
  priceInr: number;
  soldAt: Date | null;
  attributes: unknown;
}

interface StoredPriceHistory {
  id: string;
  listingId: string;
  oldPriceInr: number;
  newPriceInr: number;
  changedById: string | null;
  source: string;
  changedAt: Date;
}

function createInMemoryPartnerPrisma() {
  const leads = new Map<string, StoredDealerLead>();
  const sources = new Map<string, StoredCatalogSource>();
  const itemMaps = new Map<string, StoredCatalogItemMap>();
  const listings = new Map<string, StoredListing>();
  const priceHistory: StoredPriceHistory[] = [];

  const users = new Map<string, { id: string; role: string; status: string; deletedAt: null }>([
    [DEALER_USER_ID, { id: DEALER_USER_ID, role: 'USER', status: 'ACTIVE', deletedAt: null }],
    [OTHER_USER_ID, { id: OTHER_USER_ID, role: 'USER', status: 'ACTIVE', deletedAt: null }],
    [ADMIN_USER_ID, { id: ADMIN_USER_ID, role: 'ADMIN', status: 'ACTIVE', deletedAt: null }],
  ]);

  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => undefined,
    $executeRaw: async (sqlObj: { values?: unknown[] }) => {
      // Extract parameters from Prisma.sql INSERT INTO public.listings (...)
      const vals = sqlObj?.values ?? [];
      if (vals.length >= 13) {
        const listing: StoredListing = {
          id: String(vals[0]),
          publicCode: String(vals[1]),
          sellerId: String(vals[2]),
          modeKey: 'motors',
          categoryKey: 'motors.cars',
          localityName: String(vals[4]),
          district: String(vals[5]),
          listingType: 'SALE',
          status: String(vals[6]),
          title: String(vals[7]),
          description: String(vals[8]),
          priceInr: Number(vals[9]),
          soldAt: null,
          attributes: typeof vals[10] === 'string' ? JSON.parse(vals[10]) : vals[10],
        };
        listings.set(listing.id, listing);
      }
      return 1;
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => users.get(where.id) ?? null,
    },
    category: {
      findFirst: async () => ({
        id: '00000000-0000-4000-8000-000000000099',
        key: 'motors.cars',
      }),
    },
    dealerLead: {
      findUnique: async ({ where }: { where: { id?: string; externalRef?: string } }) => {
        if (where.id) return leads.get(where.id) ?? null;
        if (where.externalRef) {
          for (const lead of leads.values()) {
            if (lead.externalRef === where.externalRef) return lead;
          }
        }
        return null;
      },
      groupBy: async ({ where }: { where?: { district?: { equals?: string } } }) => {
        const eq = where?.district?.equals?.toLowerCase();
        const counts = new Map<string, number>();
        for (const lead of leads.values()) {
          if (eq && lead.district.toLowerCase() !== eq) continue;
          counts.set(lead.stage, (counts.get(lead.stage) ?? 0) + 1);
        }
        return Array.from(counts, ([stage, n]) => ({ stage, _count: { _all: n } }));
      },
      findMany: async ({ where }: { where?: Record<string, unknown> } = {}) => {
        let rows = Array.from(leads.values());
        if (where?.district && typeof where.district === 'object') {
          const eq = String((where.district as { equals?: string }).equals ?? '').toLowerCase();
          rows = rows.filter((r) => r.district.toLowerCase() === eq);
        }
        if (typeof where?.stage === 'string') {
          rows = rows.filter((r) => r.stage === where.stage);
        }
        return rows;
      },
      create: async ({ data }: { data: Partial<StoredDealerLead> }) => {
        const now = new Date();
        const row: StoredDealerLead = {
          id: randomUUID(),
          district: data.district ?? 'Thrissur',
          state: data.state ?? 'Kerala',
          name: data.name ?? '',
          locality: data.locality ?? null,
          address: data.address ?? null,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          phone: data.phone ?? null,
          altPhones: data.altPhones ?? [],
          websiteUrl: data.websiteUrl ?? null,
          source: data.source ?? 'OSM',
          externalRef: data.externalRef ?? '',
          stage: data.stage ?? 'DISCOVERED',
          linkedUserId: null,
          notes: data.notes ?? null,
          createdAt: now,
          updatedAt: now,
        };
        leads.set(row.id, row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredDealerLead>;
      }) => {
        const existing = leads.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        leads.set(where.id, updated);
        return updated;
      },
    },
    dealerCatalogSource: {
      findUnique: async ({ where }: { where: { id: string } }) => sources.get(where.id) ?? null,
      findMany: async ({ where }: { where?: { dealerUserId?: string } } = {}) => {
        const all = Array.from(sources.values());
        if (where?.dealerUserId) {
          return all.filter((s) => s.dealerUserId === where.dealerUserId);
        }
        return all;
      },
      create: async ({ data }: { data: Partial<StoredCatalogSource> }) => {
        const now = new Date();
        const row: StoredCatalogSource = {
          id: randomUUID(),
          dealerUserId: data.dealerUserId!,
          dealerLeadId: data.dealerLeadId ?? null,
          name: data.name!,
          sourceType: data.sourceType!,
          sourceUrl: data.sourceUrl ?? null,
          consentAcceptedAt: data.consentAcceptedAt ?? now,
          consentIp: data.consentIp ?? null,
          syncIntervalHours: data.syncIntervalHours ?? 24,
          lastSyncedAt: null,
          lastSyncStatus: null,
          lastSyncSummary: null,
          activeCarsCount: 0,
          enabled: data.enabled ?? true,
          createdAt: now,
          updatedAt: now,
        };
        sources.set(row.id, row);
        return row;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; lastSyncedAt: Date | null };
        data: Partial<StoredCatalogSource>;
      }) => {
        const existing = sources.get(where.id);
        if (!existing || existing.lastSyncedAt?.getTime() !== where.lastSyncedAt?.getTime()) {
          return { count: 0 };
        }
        sources.set(where.id, { ...existing, ...data });
        return { count: 1 };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredCatalogSource>;
      }) => {
        const existing = sources.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        sources.set(where.id, updated);
        return updated;
      },
    },
    dealerCatalogItemMap: {
      findMany: async ({ where }: { where?: { sourceId?: string } } = {}) => {
        const all = Array.from(itemMaps.values());
        if (where?.sourceId) {
          return all.filter((m) => m.sourceId === where.sourceId);
        }
        return all;
      },
      count: async ({ where }: { where?: { sourceId?: string; status?: string } } = {}) => {
        return Array.from(itemMaps.values()).filter(
          (m) =>
            (!where?.sourceId || m.sourceId === where.sourceId) &&
            (!where?.status || m.status === where.status),
        ).length;
      },
      create: async ({ data }: { data: Partial<StoredCatalogItemMap> }) => {
        const now = new Date();
        const row: StoredCatalogItemMap = {
          id: randomUUID(),
          sourceId: data.sourceId!,
          externalSku: data.externalSku!,
          listingId: data.listingId!,
          lastHash: data.lastHash!,
          status: data.status ?? 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        };
        itemMaps.set(row.id, row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredCatalogItemMap>;
      }) => {
        const existing = itemMaps.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data, updatedAt: new Date() };
        itemMaps.set(where.id, updated);
        return updated;
      },
    },
    listing: {
      findUnique: async ({ where }: { where: { id: string } }) => listings.get(where.id) ?? null,
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<StoredListing>;
      }) => {
        const existing = listings.get(where.id);
        if (!existing) throw new Error('Listing not found');
        const updated = { ...existing, ...data };
        listings.set(where.id, updated);
        return updated;
      },
    },
    listingPriceHistory: {
      create: async ({ data }: { data: Omit<StoredPriceHistory, 'id' | 'changedAt'> }) => {
        const entry: StoredPriceHistory = {
          id: randomUUID(),
          ...data,
          changedAt: new Date(),
        };
        priceHistory.push(entry);
        return entry;
      },
    },
  } as unknown as PrismaClient;

  return { prisma, leads, sources, itemMaps, listings, priceHistory };
}

describe('1. Overpass Discovery (all 14 Kerala districts, query builder & element parser)', () => {
  it('defines bounding boxes for all 14 Kerala districts', () => {
    const districts = Object.keys(KERALA_DISTRICT_BBOXES);
    expect(districts).toHaveLength(14);
    const expected = [
      'Thrissur',
      'Ernakulam',
      'Kozhikode',
      'Thiruvananthapuram',
      'Palakkad',
      'Malappuram',
      'Kannur',
      'Kottayam',
      'Kollam',
      'Alappuzha',
      'Idukki',
      'Pathanamthitta',
      'Wayanad',
      'Kasaragod',
    ];
    for (const district of expected) {
      const bbox = KERALA_DISTRICT_BBOXES[district];
      expect(bbox, `Missing bbox for ${district}`).toBeDefined();
      expect(bbox![0]).toBeLessThan(bbox![2]); // south < north
      expect(bbox![1]).toBeLessThan(bbox![3]); // west < east
      const query = buildOverpassDealerQuery(district);
      expect(query).toContain('node["shop"="car"]');
      expect(query).toContain('way["amenity"="car_dealer"]');
      expect(query).toContain('out center tags;');
    }
  });

  it('parses and deduplicates OSM showroom elements cleanly', () => {
    const leads = parseOverpassElements(
      [
        {
          type: 'node',
          id: 1001,
          lat: 10.5276,
          lon: 76.2144,
          tags: {
            name: 'Thrissur Auto Mall',
            'addr:suburb': 'Punkunnam',
            'addr:street': 'MG Road',
            phone: '+91 487 2381111',
            website: 'thrissurautomall.in',
          },
        },
        // Exact duplicate externalRef
        {
          type: 'node',
          id: 1001,
          lat: 10.5276,
          lon: 76.2144,
          tags: { name: 'Thrissur Auto Mall' },
        },
        // Duplicate showroom mapped as way at same locality
        {
          type: 'way',
          id: 2002,
          center: { lat: 10.5277, lon: 76.2145 },
          tags: {
            name: 'Thrissur Auto Mall',
            'addr:suburb': 'Punkunnam',
          },
        },
        // Distinct dealer
        {
          type: 'way',
          id: 3003,
          center: { lat: 10.515, lon: 76.22 },
          tags: {
            name: 'Kochi Highway Pre-Owned Cars',
            'addr:city': 'Ollur',
            'contact:phone': '+91 98470 12345',
            'contact:website': 'https://kochihighwaycars.in',
          },
        },
        // Unnamed element (should be skipped)
        { type: 'node', id: 4004, lat: 10.5, lon: 76.2, tags: { shop: 'car' } },
      ],
      'Thrissur',
      'Kerala',
    );

    expect(leads).toHaveLength(2);
    expect(leads[0]).toMatchObject({
      externalRef: 'osm:node/1001',
      name: 'Thrissur Auto Mall',
      locality: 'Punkunnam',
      phone: '+91 487 2381111',
      websiteUrl: 'https://thrissurautomall.in',
      district: 'Thrissur',
      state: 'Kerala',
    });
    expect(leads[1]).toMatchObject({
      externalRef: 'osm:way/3003',
      name: 'Kochi Highway Pre-Owned Cars',
      locality: 'Ollur',
      websiteUrl: 'https://kochihighwaycars.in',
    });
  });

  it('falls back to mirror endpoint and sends identifiable User-Agent', async () => {
    const calls: Array<{ url: string; ua: string | null }> = [];
    const mockFetch: typeof fetch = vi.fn(async (input, init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      calls.push({ url, ua: headers.get('user-agent') });
      if (url === OVERPASS_PRIMARY_URL) {
        return new Response('Too Many Requests', { status: 429 });
      }
      return new Response(
        JSON.stringify({
          elements: [
            {
              type: 'node',
              id: 777,
              lat: 10.52,
              lon: 76.21,
              tags: { name: 'Swaraj Round Motors', 'addr:city': 'Thrissur' },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });

    const leads = await discoverShowroomsViaOverpass('Thrissur', 'Kerala', mockFetch);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toBe(OVERPASS_PRIMARY_URL);
    expect(calls[1]?.url).toBe(OVERPASS_FALLBACK_URL);
    expect(calls[0]?.ua).toBe(OVERPASS_USER_AGENT);
    expect(leads).toHaveLength(1);
    expect(leads[0]?.name).toBe('Swaraj Round Motors');
  });
});

describe('2. Strict Third-Party Classifieds Hard Denylist & SSRF Guard', () => {
  const blockedUrls = [
    'https://www.olx.in/kerala_g2007599/cars_c84',
    'https://olx.com/listing/123',
    'https://www.cardekho.com/used-cars+in+thrissur',
    'https://www.cars24.com/buy-used-cars-kochi/',
    'https://www.spinny.com/used-cars-in-kochi/s/',
    'https://www.carwale.com/used/cars-in-thrissur/',
    'https://droom.in/cars',
    'https://www.facebook.com/marketplace/thrissur/vehicles',
    'https://fb.com/keralausedcars',
    'https://www.instagram.com/thrissurcars/',
    'https://www.justdial.com/Thrissur/Used-Car-Dealers',
    'https://www.sulekha.com/used-cars/thrissur',
    'https://www.quikr.com/cars',
    'https://maps.google.com/?q=car+dealers+thrissur',
    'https://www.indiamart.com/proddetail/used-car.html',
    'https://www.tradeindia.com/cars',
    // SSRF loopback & private IP ranges
    'http://localhost:8080/inventory.json',
    'http://127.0.0.1/cars.csv',
    'http://10.0.0.5/feed.json',
    'http://192.168.1.25/stock',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]:3000/cars',
  ];

  it.each(blockedUrls)('rejects blocked/SSRF URL with HTTP 400: %s', (badUrl) => {
    expect(() => assertAllowedFirstPartyCatalogUrl(badUrl, 'OWN_WEBSITE_FEED')).toThrowError(
      expect.objectContaining({ statusCode: 400 }),
    );
  });

  it('allows first-party dealer domains and allows docs.google.com ONLY for GOOGLE_SHEET', () => {
    expect(
      assertAllowedFirstPartyCatalogUrl('https://thrissurautomall.in/inventory', 'OWN_WEBSITE_FEED')
        .hostname,
    ).toBe('thrissurautomall.in');

    expect(
      assertAllowedFirstPartyCatalogUrl(
        'https://docs.google.com/spreadsheets/d/abc123XYZ/edit#gid=0',
        'GOOGLE_SHEET',
      ).hostname,
    ).toBe('docs.google.com');

    expect(() =>
      assertAllowedFirstPartyCatalogUrl(
        'https://docs.google.com/spreadsheets/d/abc123XYZ/edit',
        'OWN_WEBSITE_FEED',
      ),
    ).toThrowError(expect.objectContaining({ statusCode: 400 }));
  });
});

describe('3. robots.txt Compliance Checker', () => {
  it('blocks paths disallowed by Disallow: / and Disallow: /inventory', async () => {
    const disallowAllFetch: typeof fetch = vi.fn(
      async () => new Response('User-agent: *\nDisallow: /\n', { status: 200 }),
    );
    expect(
      await isAllowedByRobotsTxt('https://dealer-a.in/cars', disallowAllFetch),
    ).toBe(false);

    const disallowInventoryFetch: typeof fetch = vi.fn(
      async () =>
        new Response(
          'User-agent: *\nDisallow: /inventory\nAllow: /public-feed\n',
          { status: 200 },
        ),
    );
    expect(
      await isAllowedByRobotsTxt('https://dealer-b.in/inventory/cars', disallowInventoryFetch),
    ).toBe(false);
    expect(
      await isAllowedByRobotsTxt('https://dealer-b.in/public-feed/cars.json', disallowInventoryFetch),
    ).toBe(true);
  });

  it('respects specific SellOxPartnerSync rules and allows when robots.txt is 404', async () => {
    const specificBlockFetch: typeof fetch = vi.fn(
      async () =>
        new Response(
          'User-agent: *\nAllow: /\n\nUser-agent: SellOxPartnerSync\nDisallow: /stock\n',
          { status: 200 },
        ),
    );
    expect(
      await isAllowedByRobotsTxt('https://dealer-c.in/stock/cars', specificBlockFetch),
    ).toBe(false);
    expect(
      await isAllowedByRobotsTxt('https://dealer-c.in/catalog/cars', specificBlockFetch),
    ).toBe(true);

    const notFoundFetch: typeof fetch = vi.fn(async () => new Response('Not Found', { status: 404 }));
    expect(await isAllowedByRobotsTxt('https://dealer-d.in/cars', notFoundFetch)).toBe(true);
  });
});

describe('4. Google Sheets URL Conversion & CSV Vehicle Parser', () => {
  it('converts Google Sheets /edit URLs to /export?format=csv preserving gid', () => {
    expect(
      normalizeGoogleSheetCsvUrl(
        'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=42',
      ),
    ).toBe(
      'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/export?format=csv&gid=42',
    );
  });

  it('parses CSV rows including SOLD rows and quoted fields', () => {
    const csv = [
      'sku,title,brand,model,variant,year,fuel,transmission,odometerKm,owners,registration,priceInr,locality,status,description',
      'SKU-101,2020 Hyundai Creta SX,Hyundai,Creta,SX,2020,Diesel,Automatic,"38,500",1,KL-08,12.5 Lakh,Thrissur,ACTIVE,"Single owner, company service"',
      'SKU-102,2018 Maruti Baleno Delta,Maruti,Baleno,Delta,2018,Petrol,Manual,52000,2,KL-07,485000,Edappally,SOLD,Sold out',
    ].join('\n');

    const rows = parseVehicleCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      externalSku: 'SKU-101',
      title: '2020 Hyundai Creta SX',
      brand: 'Hyundai',
      model: 'Creta',
      variant: 'SX',
      year: 2020,
      fuelType: 'Diesel',
      transmission: 'Automatic',
      odometerKm: 38500,
      owners: 1,
      registrationCode: 'KL-08',
      priceInr: 1_250_000,
      locality: 'Thrissur',
      status: 'ACTIVE',
    });
    expect(rows[1]).toMatchObject({
      externalSku: 'SKU-102',
      priceInr: 485_000,
      status: 'SOLD',
    });
  });
});

describe('5. WhatsApp Kerala Car Stock Broadcast Parser', () => {
  it('parses Kerala WhatsApp car posts with KL-08 reg, km, fuel, Lakh/Cr price & locality', () => {
    const text = [
      '2019 Maruti Swift VXI KL-08 42,000 km Petrol Manual 5.45L Thrissur',
      '',
      '2022 Toyota Innova Crysta GX\nKL 07 • 28k km • Diesel • Automatic • 1st owner\n₹21,50,000 • Kochi',
      '',
      '2023 BMW X1 sDrive18i\n1.2 Cr • Petrol • Automatic • Ernakulam',
    ].join('\n');

    const items = parseWhatsappCarBroadcast(text);
    expect(items).toHaveLength(3);

    expect(items[0]).toMatchObject({
      brand: 'Maruti',
      model: 'Swift',
      variant: 'VXI',
      year: 2019,
      fuelType: 'Petrol',
      transmission: 'Manual',
      odometerKm: 42000,
      registrationCode: 'KL-08',
      priceInr: 545_000,
      locality: 'Thrissur',
      status: 'ACTIVE',
      title: '2019 Maruti Swift VXI',
    });
    expect(items[0]!.externalSku).toMatch(/^wa-[a-f0-9]{12}$/);

    expect(items[1]).toMatchObject({
      brand: 'Toyota',
      year: 2022,
      fuelType: 'Diesel',
      transmission: 'Automatic',
      odometerKm: 28000,
      owners: 1,
      registrationCode: 'KL-07',
      priceInr: 2_150_000,
      locality: 'Kochi',
    });

    expect(items[2]).toMatchObject({
      brand: 'BMW',
      year: 2023,
      priceInr: 12_000_000,
      locality: 'Ernakulam',
    });
  });
});

describe('6. First-Party Schema.org Car / Vehicle JSON-LD Extractor', () => {
  it('extracts Car, Vehicle, and ItemList JSON-LD blocks cleanly', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "item": {
                    "@type": "Car",
                    "sku": "TCR-CAR-01",
                    "name": "2021 Tata Nexon XZ+",
                    "brand": { "@type": "Brand", "name": "Tata" },
                    "model": "Nexon",
                    "vehicleModelDate": "2021",
                    "fuelType": "Petrol",
                    "vehicleTransmission": "AMT",
                    "mileageFromOdometer": { "@type": "QuantitativeValue", "value": 31000, "unitCode": "KMT" },
                    "offers": {
                      "@type": "Offer",
                      "price": "895000",
                      "priceCurrency": "INR",
                      "availability": "https://schema.org/InStock"
                    },
                    "image": "/images/nexon.jpg"
                  }
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "item": {
                    "@type": "Vehicle",
                    "sku": "TCR-CAR-02",
                    "name": "2018 Honda City VX",
                    "brand": "Honda",
                    "model": "City",
                    "vehicleModelDate": 2018,
                    "offers": {
                      "@type": "Offer",
                      "price": 725000,
                      "availability": "https://schema.org/SoldOut"
                    }
                  }
                }
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const vehicles = extractVehiclesFromJsonLdHtml(html, 'https://thrissurautomall.in/inventory');
    expect(vehicles).toHaveLength(2);
    expect(vehicles[0]).toMatchObject({
      externalSku: 'TCR-CAR-01',
      title: '2021 Tata Nexon XZ+',
      brand: 'Tata',
      model: 'Nexon',
      year: 2021,
      fuelType: 'Petrol',
      transmission: 'AMT',
      odometerKm: 31000,
      priceInr: 895_000,
      status: 'ACTIVE',
      imageUrls: ['https://thrissurautomall.in/images/nexon.jpg'],
    });
    expect(vehicles[1]).toMatchObject({
      externalSku: 'TCR-CAR-02',
      title: '2018 Honda City VX',
      priceInr: 725_000,
      status: 'SOLD',
    });

    expect(computeVehicleHash(vehicles[0]!)).toHaveLength(64);
  });
});

describe('7. End-to-End Partner Discovery & Authorized Catalog Sync Routes', () => {
  const openApps: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) await app.close();
    }
  });

  async function createTestApp(fetchImpl?: typeof fetch) {
    const db = createInMemoryPartnerPrisma();
    const app = await buildApp({
      prisma: db.prisma,
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      phase4Modules: {
        partners: {
          ...(fetchImpl ? { fetchImpl } : {}),
        },
      },
      logger: false,
    });
    openApps.push(app);
    await app.ready();

    const dealerToken = await signAccessToken(
      { userId: DEALER_USER_ID, role: 'USER', sessionId: 'sess-dealer-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );
    const otherToken = await signAccessToken(
      { userId: OTHER_USER_ID, role: 'USER', sessionId: 'sess-other-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );
    const adminToken = await signAccessToken(
      { userId: ADMIN_USER_ID, role: 'ADMIN', sessionId: 'sess-admin-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );

    return { app, db, dealerToken, otherToken, adminToken };
  }

  it('enforces consentAccepted: true and rejects third-party classifieds on POST /v1/partners/sources', async () => {
    const { app, dealerToken } = await createTestApp();

    // Rejects consentAccepted: false with 400
    const noConsentResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/sources',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        name: 'Thrissur Auto Mall Stock',
        sourceType: 'CSV',
        consentAccepted: false,
      },
    });
    expect(noConsentResp.statusCode).toBe(400);

    // Rejects third-party classifieds URL (olx.in) with 400
    const olxResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/sources',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        name: 'OLX Scrape Attempt',
        sourceType: 'OWN_WEBSITE_FEED',
        sourceUrl: 'https://www.olx.in/kerala/cars',
        consentAccepted: true,
      },
    });
    expect(olxResp.statusCode).toBe(400);

    // Accepts valid first-party dealer source with consentAccepted: true
    const okResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/sources',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        name: 'Thrissur Auto Mall CSV',
        sourceType: 'CSV',
        consentAccepted: true,
      },
    });
    expect(okResp.statusCode).toBe(201);
    const created = okResp.json().data;
    expect(created.name).toBe('Thrissur Auto Mall CSV');
    expect(created.consentAcceptedAt).toBeTruthy();
  });

  it('creates listings, logs ListingPriceHistory on price change, and auto-marks removed SKUs as SOLD', async () => {
    const { app, db, dealerToken, otherToken } = await createTestApp();

    // 1. Register authorized CSV catalog source
    const createSourceResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/sources',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        name: 'Thrissur Dealer Stock',
        sourceType: 'CSV',
        consentAccepted: true,
      },
    });
    expect(createSourceResp.statusCode).toBe(201);
    const sourceId: string = createSourceResp.json().data.id;

    // Non-owner cannot sync this source (403)
    const forbiddenSync = await app.inject({
      method: 'POST',
      url: `/v1/partners/sources/${sourceId}/sync`,
      headers: { Authorization: `Bearer ${otherToken}` },
      payload: { csvText: 'sku,title,priceInr\nS1,2020 Swift,500000' },
    });
    expect(forbiddenSync.statusCode).toBe(403);

    // 2. First sync: creates 2 active listings
    const csvSync1 = [
      'sku,title,brand,model,year,fuel,transmission,odometerKm,registration,priceInr,locality,status',
      'CAR-1,2019 Maruti Swift VXI,Maruti,Swift,2019,Petrol,Manual,42000,KL-08,545000,Thrissur,ACTIVE',
      'CAR-2,2021 Hyundai i20 Asta,Hyundai,i20,2021,Petrol,IVT,24000,KL-08,780000,Thrissur,ACTIVE',
    ].join('\n');

    const sync1Resp = await app.inject({
      method: 'POST',
      url: `/v1/partners/sources/${sourceId}/sync`,
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        csvText: csvSync1,
        publishImmediately: true,
        district: 'Thrissur',
      },
    });
    expect(sync1Resp.statusCode).toBe(200);
    expect(sync1Resp.json().data).toMatchObject({
      sourceId,
      status: 'SUCCESS',
      parsedCount: 2,
      createdCount: 2,
      updatedCount: 0,
      markedSoldCount: 0,
      activeCarsCount: 2,
    });
    expect(db.listings.size).toBe(2);
    expect(db.priceHistory).toHaveLength(0);

    // 3. Second sync: CAR-1 drops price from 545000 -> 515000; CAR-2 is removed from feed -> auto-SOLD
    const csvSync2 = [
      'sku,title,brand,model,year,fuel,transmission,odometerKm,registration,priceInr,locality,status',
      'CAR-1,2019 Maruti Swift VXI,Maruti,Swift,2019,Petrol,Manual,42000,KL-08,515000,Thrissur,ACTIVE',
    ].join('\n');

    const sync2Resp = await app.inject({
      method: 'POST',
      url: `/v1/partners/sources/${sourceId}/sync`,
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        csvText: csvSync2,
        publishImmediately: true,
        district: 'Thrissur',
      },
    });
    expect(sync2Resp.statusCode).toBe(200);
    expect(sync2Resp.json().data).toMatchObject({
      createdCount: 0,
      updatedCount: 1,
      markedSoldCount: 1,
      activeCarsCount: 1,
    });

    // Verify ListingPriceHistory recorded the exact price change
    expect(db.priceHistory).toHaveLength(1);
    expect(db.priceHistory[0]).toMatchObject({
      oldPriceInr: 545_000,
      newPriceInr: 515_000,
      source: 'IMPORT',
    });

    // Verify removed CAR-2 listing and itemMap were automatically marked SOLD
    const maps = Array.from(db.itemMaps.values());
    const car1Map = maps.find((m) => m.externalSku === 'CAR-1')!;
    const car2Map = maps.find((m) => m.externalSku === 'CAR-2')!;
    expect(car1Map.status).toBe('ACTIVE');
    expect(db.listings.get(car1Map.listingId)?.priceInr).toBe(515_000);
    expect(car2Map.status).toBe('SOLD');
    expect(db.listings.get(car2Map.listingId)?.status).toBe('SOLD');
  });

  it('supports admin Overpass discovery, lead listing/patching, and WhatsApp parse endpoint', async () => {
    const mockFetch: typeof fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          elements: [
            {
              type: 'node',
              id: 9001,
              lat: 10.527,
              lon: 76.214,
              tags: {
                name: 'Popular Pre-Owned Thrissur',
                'addr:suburb': 'Punkunnam',
                phone: '+91 487 2223333',
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const { app, dealerToken, adminToken } = await createTestApp(mockFetch);

    // Non-admin rejected on discover (403)
    const nonAdminDiscover = await app.inject({
      method: 'POST',
      url: '/v1/admin/partners/discover',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: { district: 'Thrissur' },
    });
    expect(nonAdminDiscover.statusCode).toBe(403);

    // Admin discovers showrooms
    const discoverResp = await app.inject({
      method: 'POST',
      url: '/v1/admin/partners/discover',
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { district: 'Thrissur', state: 'Kerala' },
    });
    expect(discoverResp.statusCode).toBe(200);
    expect(discoverResp.json().data).toMatchObject({
      district: 'Thrissur',
      discoveredCount: 1,
      createdCount: 1,
      updatedCount: 0,
    });
    const leadId = discoverResp.json().data.items[0].id as string;

    // Admin lists leads with summary counts
    const leadsResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/partners/leads?district=Thrissur',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(leadsResp.statusCode).toBe(200);
    expect(leadsResp.json().data.summary).toMatchObject({
      DISCOVERED: 1,
      total: 1,
    });

    // Filtering by another stage empties the list but keeps the overall counts
    const filteredResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/partners/leads?district=Thrissur&stage=CONTACTED&limit=2000',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(filteredResp.statusCode).toBe(200);
    expect(filteredResp.json().data.items).toHaveLength(0);
    expect(filteredResp.json().data.summary).toMatchObject({ DISCOVERED: 1, total: 1 });

    // Admin updates lead stage to CONSENTED
    const patchResp = await app.inject({
      method: 'PATCH',
      url: `/v1/admin/partners/leads/${leadId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { stage: 'CONSENTED', notes: 'Signed dealer catalog sync consent' },
    });
    expect(patchResp.statusCode).toBe(200);
    expect(patchResp.json().data.stage).toBe('CONSENTED');

    // Admin saves a phone number: stored in one format, and refused when unreadable
    const savePhone = (phone: string | null) =>
      app.inject({
        method: 'PATCH',
        url: `/v1/admin/partners/leads/${leadId}`,
        headers: { Authorization: `Bearer ${adminToken}` },
        payload: { phone },
      });
    for (const typed of ['98470 12345', '098470-12345', '+91 98470 12345']) {
      const saved = await savePhone(typed);
      expect(saved.statusCode).toBe(200);
      expect(saved.json().data.phone).toBe('+919847012345');
    }
    for (const bad of ['12345', 'call later', '98470 12345, 98470 12346']) {
      expect((await savePhone(bad)).statusCode).toBe(400);
    }

    // Discovering the district again keeps the number saved by hand
    const rediscoverResp = await app.inject({
      method: 'POST',
      url: '/v1/admin/partners/discover',
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { district: 'Thrissur', state: 'Kerala' },
    });
    expect(rediscoverResp.json().data).toMatchObject({ createdCount: 0, updatedCount: 1 });
    expect(rediscoverResp.json().data.items[0].phone).toBe('+919847012345');

    const clearedPhone = await savePhone('');
    expect(clearedPhone.statusCode).toBe(200);
    expect(clearedPhone.json().data.phone).toBeNull();

    // Authenticated user parses WhatsApp broadcast
    const waResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/whatsapp-parse',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        text: '2019 Maruti Swift VXI KL-08 42,000 km Petrol 5.45L Thrissur',
      },
    });
    expect(waResp.statusCode).toBe(200);
    expect(waResp.json().data.items).toHaveLength(1);
    expect(waResp.json().data.items[0].priceInr).toBe(545_000);
  });
});

describe('8. Scheduled catalog sync', () => {
  const HOUR = 3_600_000;
  const T0 = new Date('2026-12-30T06:00:00.000Z');
  const log = { info: () => undefined, warn: () => undefined };
  const TWO_CARS = 'sku,title,priceInr\nA,2020 Swift,500000\nB,2021 i20,700000';

  async function setup(overrides: Partial<StoredCatalogSource> = {}) {
    const db = createInMemoryPartnerPrisma();
    const source = await db.prisma.dealerCatalogSource.create({
      data: {
        dealerUserId: DEALER_USER_ID,
        name: 'Dealer feed',
        sourceType: 'CSV',
        sourceUrl: 'https://dealer.example/stock.csv',
        consentAcceptedAt: T0,
        syncIntervalHours: 6,
      },
    });
    db.sources.set(source.id, {
      ...db.sources.get(source.id)!,
      lastSyncedAt: T0,
      lastSyncStatus: 'SUCCESS',
      lastSyncSummary: { settings: { publishImmediately: true, district: 'Kollam' } },
      ...overrides,
    });
    let body = TWO_CARS;
    const fetchImpl = vi.fn(async () => new Response(body)) as unknown as typeof fetch;
    const sweep = (hours: number) =>
      runDueCatalogSyncs({
        prisma: db.prisma,
        fetchImpl,
        now: () => new Date(T0.getTime() + hours * HOUR),
        log,
      });
    return { db, id: source.id, fetchImpl, sweep, setBody: (next: string) => (body = next) };
  }

  it('waits for the interval, then syncs with the saved publish and district choices', async () => {
    const { db, id, fetchImpl, sweep } = await setup();
    expect(await sweep(5)).toBe(0);
    expect(fetchImpl).not.toHaveBeenCalled();

    expect(await sweep(6)).toBe(1);
    const listings = Array.from(db.listings.values());
    expect(listings).toHaveLength(2);
    expect(listings.every((l) => l.status === 'ACTIVE')).toBe(true);
    expect(listings.every((l) => l.district === 'Kollam')).toBe(true);

    expect(await sweep(7)).toBe(0);
    expect(db.sources.get(id)?.lastSyncSummary).toMatchObject({
      createdCount: 2,
      settings: { publishImmediately: true, district: 'Kollam' },
    });
  });

  it('never marks stock sold when the feed comes back empty, and retries at the next interval', async () => {
    const { db, id, sweep, setBody } = await setup();
    await sweep(6);
    setBody('<html>Sign in</html>');
    expect(await sweep(12)).toBe(0);
    expect(db.sources.get(id)?.lastSyncStatus).toBe('FAILED');
    expect(Array.from(db.listings.values()).every((l) => l.status === 'ACTIVE')).toBe(true);

    setBody('sku,title,priceInr\nA,2020 Swift,500000');
    expect(await sweep(18)).toBe(1);
    expect(Array.from(db.listings.values()).filter((l) => l.status === 'SOLD')).toHaveLength(1);
  });

  it('skips sources that were never synced by hand and dealers who are not active', async () => {
    const fresh = await setup({ lastSyncSummary: null });
    expect(await fresh.sweep(48)).toBe(0);

    const orphan = await setup({ dealerUserId: randomUUID() });
    expect(await orphan.sweep(48)).toBe(0);
    expect(orphan.fetchImpl).not.toHaveBeenCalled();
  });
});

describe('9. Guarded catalog fetch', () => {
  it('refuses redirects and hostnames that lead to private addresses', async () => {
    const redirecting = vi.fn(
      async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1:4100/' } }),
    );
    const guarded = createGuardedCatalogFetch(redirecting as unknown as typeof fetch);
    await expect(guarded('https://dealer.example/stock.csv')).rejects.toThrow(/not permitted/);
    expect(redirecting).toHaveBeenCalledTimes(1);

    const plain = vi.fn(async () => new Response('ok'));
    const resolving = (address: string) =>
      createGuardedCatalogFetch(plain as unknown as typeof fetch, async () => [address]);
    await expect(resolving('10.0.0.5')('https://dealer.example/')).rejects.toThrow(/public host/);
    await expect(resolving('fd00::1')('https://dealer.example/')).rejects.toThrow(/public host/);
    expect(plain).not.toHaveBeenCalled();
    expect(await (await resolving('93.184.216.34')('https://fcmotors.example/')).text()).toBe('ok');
  });

  it('follows a public redirect, as Google Sheets exports need', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 307,
          headers: { location: 'https://doc-00-sheets.googleusercontent.com/export' },
        }),
      )
      .mockResolvedValueOnce(new Response('sku,title'));
    const guarded = createGuardedCatalogFetch(fetchImpl as unknown as typeof fetch);
    const resp = await guarded('https://docs.google.com/spreadsheets/d/abc/export?format=csv');
    expect(await resp.text()).toBe('sku,title');
  });
});

describe('10. Hybrid AI Smart Normalizer (Gemini + Deterministic Fallback)', () => {
  const openApps: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) await app.close();
    }
  });

  function mockGeminiSuccess(items: unknown[]): typeof fetch {
    return vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ items }) }],
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
  }

  it('detects CSV/TSV vs free-form WhatsApp text accurately', () => {
    const customCsv = [
      'Expected Rate,Car Name,Running,Place,Reg No,Single Hand',
      '5.45L,2019 Maruti Swift VXI,42000 km,Thrissur,KL-08,Yes',
      '8.75L,2021 Hyundai Creta EX,31000 km,Kochi,KL-07,No',
    ].join('\n');
    expect(detectInputFormat(customCsv, 'AUTO')).toBe('CSV');
    expect(detectInputFormat(customCsv, 'WHATSAPP')).toBe('WHATSAPP');

    const tsv = 'Car\tRate\tRunning\tPlace\nSwift VXI\t5.45L\t42k\tThrissur';
    expect(detectInputFormat(tsv, 'AUTO')).toBe('CSV');

    const whatsapp = [
      '🚗🔥 2019 Swift VXI ottakai vandi KL 08 42k oodiya vandi 5.45L Thrissur',
      '',
      '💥 2021 Creta SX Diesel Auto 12.8L Kochi - BOOKED',
    ].join('\n');
    expect(detectInputFormat(whatsapp, 'AUTO')).toBe('WHATSAPP');
    expect(detectInputFormat(whatsapp, 'CSV')).toBe('CSV');
  });

  it('organizes disordered Manglish/Malayalam WhatsApp text & custom-header CSV via mocked Gemini', async () => {
    const manglishFetch = mockGeminiSuccess([
      {
        title: '2019 Maruti Suzuki Swift VXI',
        brand: 'Maruti Suzuki',
        model: 'Swift',
        variant: 'VXI',
        year: 2019,
        fuelType: 'Petrol',
        transmission: 'Manual',
        odometerKm: 42000,
        owners: 1,
        registrationCode: 'KL-08',
        priceInr: 545000,
        locality: 'Thrissur',
        status: 'ACTIVE',
        description: 'Single-owner well-maintained car in Thrissur with 42,000 km driven.',
      },
      {
        externalSku: 'STOCK-99',
        title: '2021 Hyundai Creta SX',
        brand: 'Hyundai',
        model: 'Creta',
        variant: 'SX',
        year: 2021,
        fuelType: 'Diesel',
        transmission: 'Automatic',
        odometerKm: 31000,
        owners: 1,
        registrationCode: 'KL-07',
        priceInr: '12.8L',
        locality: 'Kochi',
        status: 'SOLD',
        description: 'Already booked/sold.',
      },
      {
        title: 'Invalid Zero Price Entry',
        priceInr: 0,
        status: 'ACTIVE',
      },
    ]);

    const waResult = await normalizeDisorderedCatalogWithAi({
      rawText: '🚗 2019 Swift VXI ഒറ്റക്കൈ വണ്ടി KL 08 42k oodiyathu 5.45L Thrissur\n\n2021 Creta SX 12.8L booked',
      formatHint: 'AUTO',
      geminiApiKey: 'test-gemini-key',
      fetchImpl: manglishFetch,
    });

    expect(waResult.engine).toBe('ai_gemini');
    expect(waResult.items).toHaveLength(2);
    expect(waResult.warnings).toHaveLength(1);
    expect(waResult.warnings[0]).toMatch(/non-positive priceInr/i);
    expect(waResult.items[0]).toMatchObject({
      title: '2019 Maruti Suzuki Swift VXI',
      brand: 'Maruti Suzuki',
      model: 'Swift',
      variant: 'VXI',
      year: 2019,
      fuelType: 'Petrol',
      transmission: 'Manual',
      odometerKm: 42000,
      owners: 1,
      registrationCode: 'KL-08',
      priceInr: 545_000,
      locality: 'Thrissur',
      status: 'ACTIVE',
    });
    expect(waResult.items[0]!.externalSku).toMatch(/^ai-[a-f0-9]{12}$/);
    expect(waResult.items[1]).toMatchObject({
      externalSku: 'STOCK-99',
      priceInr: 1_280_000,
      status: 'SOLD',
    });

    // Verify custom-header CSV normalization via Gemini
    const csvFetch = mockGeminiSuccess([
      {
        externalSku: 'LOT-01',
        title: '2020 Honda City VX',
        brand: 'Honda',
        model: 'City',
        variant: 'VX',
        year: 2020,
        fuelType: 'Petrol',
        transmission: 'CVT',
        odometerKm: 36000,
        owners: 1,
        registrationCode: 'KL-08',
        priceInr: 875000,
        locality: 'Thrissur',
        status: 'ACTIVE',
        description: 'Single hand Honda City VX with 36,000 km.',
      },
    ]);

    const csvResult = await normalizeDisorderedCatalogWithAi({
      rawText: [
        'Stock Code,Car,Expected Rate,Running,Place,Reg No,Single Hand',
        'LOT-01,2020 Honda City VX CVT,8.75 asking,36k,Thrissur,KL 08,Yes',
      ].join('\n'),
      formatHint: 'CSV',
      geminiApiKey: 'test-gemini-key',
      fetchImpl: csvFetch,
    });

    expect(csvResult.engine).toBe('ai_gemini');
    expect(csvResult.items).toHaveLength(1);
    expect(csvResult.items[0]).toMatchObject({
      externalSku: 'LOT-01',
      title: '2020 Honda City VX',
      priceInr: 875_000,
      odometerKm: 36000,
      owners: 1,
      registrationCode: 'KL-08',
    });
  });

  it('falls back gracefully to deterministic parser when Gemini API key is missing or Gemini errors', async () => {
    const sampleWhatsapp = '2019 Maruti Swift VXI KL-08 42,000 km Petrol Manual 5.45L Thrissur';

    // Missing API key
    const noKeyResult = await normalizeDisorderedCatalogWithAi({
      rawText: sampleWhatsapp,
      geminiApiKey: undefined,
    });
    expect(noKeyResult.engine).toBe('deterministic_fallback');
    expect(noKeyResult.items).toHaveLength(1);
    expect(noKeyResult.items[0]?.priceInr).toBe(545_000);
    expect(noKeyResult.warnings.length).toBeGreaterThan(0);

    // Gemini HTTP 500 error
    const failingFetch: typeof fetch = vi.fn(
      async () => new Response('Upstream error', { status: 500 }),
    );
    const errorResult = await normalizeDisorderedCatalogWithAi({
      rawText: sampleWhatsapp,
      geminiApiKey: 'test-gemini-key',
      fetchImpl: failingFetch,
    });
    expect(errorResult.engine).toBe('deterministic_fallback');
    expect(errorResult.items).toHaveLength(1);
    expect(errorResult.items[0]?.priceInr).toBe(545_000);
    expect(errorResult.warnings[0]).toMatch(/HTTP 500/);

    // Gemini network/timeout rejection
    const timeoutFetch: typeof fetch = vi.fn(async () => {
      throw new Error('Request timed out');
    });
    const timeoutResult = await normalizeDisorderedCatalogWithAi({
      rawText: 'sku,title,priceInr\nS-1,2021 Tata Nexon,850000',
      geminiApiKey: 'test-gemini-key',
      fetchImpl: timeoutFetch,
    });
    expect(timeoutResult.engine).toBe('deterministic_fallback');
    expect(timeoutResult.items).toHaveLength(1);
    expect(timeoutResult.items[0]?.externalSku).toBe('S-1');
    expect(timeoutResult.warnings[0]).toMatch(/timed out/);
  });

  it('supports useAi: false, useAi: true on /v1/partners/whatsapp-parse and useAi: true on /v1/partners/sources/:id/sync', async () => {
    const geminiFetch = mockGeminiSuccess([
      {
        externalSku: 'AI-SWIFT-1',
        title: '2019 Maruti Suzuki Swift VXI',
        brand: 'Maruti Suzuki',
        model: 'Swift',
        variant: 'VXI',
        year: 2019,
        fuelType: 'Petrol',
        transmission: 'Manual',
        odometerKm: 42000,
        owners: 1,
        registrationCode: 'KL-08',
        priceInr: 545000,
        locality: 'Thrissur',
        status: 'ACTIVE',
        description: 'Single owner Swift VXI in Thrissur.',
      },
    ]);

    const db = createInMemoryPartnerPrisma();
    const app = await buildApp({
      prisma: db.prisma,
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: {
        ...process.env,
        JWT_ACCESS_SECRET: TEST_JWT_SECRET,
        GEMINI_API_KEY: 'test-gemini-key',
        GEMINI_TEXT_MODEL: 'gemini-2.5-flash-lite',
      },
      phase4Modules: {
        partners: {
          fetchImpl: geminiFetch,
        },
      },
      logger: false,
    });
    openApps.push(app);
    await app.ready();

    const dealerToken = await signAccessToken(
      { userId: DEALER_USER_ID, role: 'USER', sessionId: 'sess-ai-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );

    // 1. Deterministic mode (useAi: false) bypasses Gemini and returns engine + warnings
    const deterministicResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/whatsapp-parse',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        text: '2019 Maruti Swift VXI KL-08 42,000 km Petrol 5.45L',
        useAi: false,
        defaultLocality: 'Thrissur',
      },
    });
    expect(deterministicResp.statusCode).toBe(200);
    expect(deterministicResp.json().data).toMatchObject({
      engine: 'deterministic_fallback',
      warnings: [],
    });
    expect(deterministicResp.json().data.items).toHaveLength(1);
    expect(deterministicResp.json().data.items[0].locality).toBe('Thrissur');
    expect(geminiFetch).not.toHaveBeenCalled();

    // 2. Hybrid AI mode (default useAi: true) calls Gemini
    const aiResp = await app.inject({
      method: 'POST',
      url: '/v1/partners/whatsapp-parse',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        text: '🚗 2019 Swift VXI ottakai KL 08 42k 5.45L Thrissur',
        useAi: true,
      },
    });
    expect(aiResp.statusCode).toBe(200);
    expect(aiResp.json().data).toMatchObject({
      engine: 'ai_gemini',
      warnings: [],
    });
    expect(aiResp.json().data.items[0]).toMatchObject({
      externalSku: 'AI-SWIFT-1',
      priceInr: 545_000,
    });
    expect(geminiFetch).toHaveBeenCalledTimes(1);

    // 3. POST /v1/partners/sources/:id/sync with useAi: true on WHATSAPP_BATCH
    const createSrc = await app.inject({
      method: 'POST',
      url: '/v1/partners/sources',
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        name: 'Dealer WhatsApp AI Stock',
        sourceType: 'WHATSAPP_BATCH',
        consentAccepted: true,
      },
    });
    expect(createSrc.statusCode).toBe(201);
    const sourceId = createSrc.json().data.id as string;

    const aiSyncResp = await app.inject({
      method: 'POST',
      url: `/v1/partners/sources/${sourceId}/sync`,
      headers: { Authorization: `Bearer ${dealerToken}` },
      payload: {
        whatsappText: '🚗 2019 Swift VXI ottakai KL 08 42k 5.45L Thrissur',
        useAi: true,
        publishImmediately: true,
        district: 'Thrissur',
      },
    });
    expect(aiSyncResp.statusCode).toBe(200);
    expect(aiSyncResp.json().data).toMatchObject({
      sourceId,
      status: 'SUCCESS',
      engine: 'ai_gemini',
      parsedCount: 1,
      createdCount: 1,
      activeCarsCount: 1,
    });
    expect(db.listings.size).toBe(1);
  });
});
