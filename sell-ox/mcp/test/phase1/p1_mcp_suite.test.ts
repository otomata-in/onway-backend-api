import { Writable } from 'node:stream';
import { createLogger } from '@sellox/config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assertNoLeakedPiiOrLocation } from '../../../packages/test-helpers/src/privacyAsserts.js';
import {
  InMemoryMcpRedis,
  InMemoryPatTokenRepository,
  McpToolRegistry,
  type McpServerInstance,
  createMcpHttpServer,
  evictPatAuthCache,
  hashPatToken,
} from '../../src/index.js';
import {
  type McpRawListingRecord,
  type McpReadToolsDataSource,
  registerPhase1McpTools,
} from '../../src/tools/registry.js';

const SELLER_ID = '11111111-1111-4111-8111-111111111111';
const USER_PAT_ID = '22222222-2222-4222-8222-222222222222';
const RAW_PAT_ACCT = 'sx_pat_p1suite_AccountReadSecret0123456789abcdef';
const EXACT_COORD = { lat: 8.5681, lng: 76.8731 };
// ~420 m offset from EXACT_COORD
const FUZZED_COORD = { lat: 8.5718, lng: 76.8742 };

const SEED_LISTING: McpRawListingRecord = {
  id: '33333333-3333-4333-8333-333333333333',
  publicCode: 'SX-P10001',
  sellerId: SELLER_ID,
  modeKey: 'motors',
  categoryKey: 'motors.scooter',
  listingType: 'SALE',
  status: 'ACTIVE',
  title: '2022 Honda Activa 6G Single Owner',
  description: 'Smooth engine, serviced at authorised centre in Kazhakkoottam.',
  priceInr: 54000,
  negotiable: true,
  openToExchange: false,
  condition: 'LIKE_NEW',
  fairPriceVerdict: 'GOOD',
  attributes: { brand: 'Honda', model: 'Activa 6G', year: 2022, km_driven: 8200 },
  localityName: 'Kazhakkoottam',
  district: 'Thiruvananthapuram',
  publicLat: FUZZED_COORD.lat,
  publicLng: FUZZED_COORD.lng,
  locationPrecision: 'APPROXIMATE',
  approxRadiusMeters: 420,
  hasBoundary: true,
  boundary: {
    type: 'Polygon',
    coordinates: [[[76.87, 8.56], [76.88, 8.56], [76.88, 8.57], [76.87, 8.56]]],
  },
  // Deliberately plant forbidden fields to verify DTO redaction under repeated calls
  location: { lat: EXACT_COORD.lat, lng: EXACT_COORD.lng },
  exactLocation: { lat: EXACT_COORD.lat, lng: EXACT_COORD.lng },
  exactLat: EXACT_COORD.lat,
  exactLng: EXACT_COORD.lng,
  riskScore: 15,
  distanceMeters: 1100,
  mediaCount: 3,
  isPromoted: false,
  seller: {
    id: SELLER_ID,
    displayName: 'Vikram R.',
    verifications: ['PHONE'],
    ratingAvg: 4.7,
    isProSeller: false,
    phone: '+919876543210',
    phoneE164: '+919876543210',
    email: 'vikram@private.example',
  },
  publishedAt: '2026-12-10T09:00:00.000Z',
  expiresAt: '2027-01-09T09:00:00.000Z',
};

const SEED_LISTING_2: McpRawListingRecord = {
  ...SEED_LISTING,
  id: '44444444-4444-4444-8444-444444444444',
  publicCode: 'SX-P10002',
  title: '2020 Honda Activa 5G',
  priceInr: 46000,
  fairPriceVerdict: 'FAIR',
};

function createSilentLogger() {
  const sink = new Writable({
    write(_chunk, _enc, cb) {
      cb();
    },
  });
  return createLogger({
    service: 'sellox-mcp-p1-suite',
    env: 'test',
    level: 'info',
    destination: sink,
  });
}

function createDataSource(): McpReadToolsDataSource {
  return {
    async listModes() {
      return [
        {
          key: 'motors',
          nameEn: 'Motors',
          nameMl: 'വാഹനങ്ങൾ',
          themePrimary: '#DC2626',
          defaultRadiusKm: 15,
          enabled: true,
          isVirtual: false,
          categories: [{ key: 'motors.scooter', nameEn: 'Scooters', nameMl: 'സ്കൂട്ടറുകൾ' }],
        },
      ];
    },
    async getCategorySchema({ categoryKey }) {
      if (categoryKey !== 'motors.scooter') return null;
      return {
        categoryKey: 'motors.scooter',
        modeKey: 'motors',
        schemaVersion: 1,
        name: { en: 'Scooters', ml: 'സ്കൂട്ടറുകൾ' },
        allowedListingTypes: ['SALE'],
        requiresCondition: true,
        supportsBoundary: false,
        fairPriceModelKey: 'motors.two_wheeler.v1',
        fields: [{ key: 'km_driven', type: 'integer', requiredForPublish: true }],
        filterableFacets: ['km_driven'],
      };
    },
    async searchListings() {
      return { items: [SEED_LISTING], nextCursor: null, hasMore: false, totalApprox: 1 };
    },
    async nearbyListings() {
      return { items: [SEED_LISTING], nextCursor: null, hasMore: false, totalApprox: 1 };
    },
    async getListing({ listingId }) {
      return listingId === SEED_LISTING.id || listingId === SEED_LISTING.publicCode
        ? SEED_LISTING
        : null;
    },
    async getListingsByIds({ listingIds }) {
      return [SEED_LISTING, SEED_LISTING_2].filter(
        (l) => listingIds.includes(l.id) || listingIds.includes(l.publicCode),
      );
    },
    async getMarketStats() {
      return {
        categoryKey: 'motors.scooter',
        areaLabel: 'Kazhakkoottam',
        windowDays: 90,
        insufficientSample: false,
        activeCount: 12,
        soldCount: 5,
        p25PriceInr: 48000,
        medianPriceInr: 54000,
        p75PriceInr: 61000,
        avgDaysOnMarket: 11,
        pricePerUnit: null,
      };
    },
    async listMyListings() {
      return {
        quota: { activeUsed: 1, activeLimit: 20, draftCount: 0 },
        items: [SEED_LISTING],
        nextCursor: null,
        hasMore: false,
      };
    },
  };
}

describe('P1-QA-04 — MCP Phase 1 Full HTTP Suite (FEATURE_MCP_WRITES=false)', () => {
  let server: McpServerInstance;
  let baseUrl: string;
  let redis: InMemoryMcpRedis;
  let patRepo: InMemoryPatTokenRepository;

  beforeEach(async () => {
    redis = new InMemoryMcpRedis();
    patRepo = new InMemoryPatTokenRepository();

    patRepo.upsertRecord({
      id: 'tok_p1_acct',
      userId: USER_PAT_ID,
      clientId: null,
      kind: 'PAT',
      name: 'P1 QA PAT',
      tokenPrefix: 'sx_pat_p1s',
      tokenHash: hashPatToken(RAW_PAT_ACCT),
      scopes: ['listings:read', 'market:read', 'account:read'],
      quotaTier: 'FREE',
      expiresAt: null,
      revokedAt: null,
      user: { id: USER_PAT_ID, status: 'ACTIVE', quotaTier: 'FREE', deletedAt: null },
    });

    const registry = new McpToolRegistry();
    registerPhase1McpTools(registry, { dataSource: createDataSource() });

    server = createMcpHttpServer({
      logger: createSilentLogger(),
      redis,
      patRepository: patRepo,
      registry,
      featureMcpWrites: false,
    });

    const bound = await server.listen(0, '127.0.0.1');
    baseUrl = bound.url;
  });

  afterEach(async () => {
    await server.close();
  });

  async function postMcp(body: unknown, headers: Record<string, string> = {}) {
    return fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...headers,
      },
      body: JSON.stringify(body),
    });
  }

  async function initSession(headers: Record<string, string> = {}) {
    const resp = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      headers,
    );
    return resp.headers.get('mcp-session-id') ?? '';
  }

  it('exposes ONLY 7 public read tools to Anonymous and 7+1 to account:read PAT, blocking export_results', async () => {
    const anonSid = await initSession();
    const anonList = (await (
      await postMcp({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { 'Mcp-Session-Id': anonSid })
    ).json()) as { result: { tools: Array<{ name: string }> } };

    expect(anonList.result.tools.map((t) => t.name).sort()).toEqual([
      'compare_listings',
      'get_category_schema',
      'get_listing',
      'get_modes',
      'market_stats',
      'nearby_listings',
      'search_listings',
    ]);

    const exportResp = (await (
      await postMcp(
        { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'export_results', arguments: {} } },
        { 'Mcp-Session-Id': anonSid },
      )
    ).json()) as { result: { isError: boolean; structuredContent: { error: { code: string } } } };
    expect(exportResp.result.isError).toBe(true);
    expect(['FORBIDDEN', 'UNAUTHORIZED']).toContain(exportResp.result.structuredContent.error.code);

    const patSid = await initSession({ Authorization: `Bearer ${RAW_PAT_ACCT}` });
    const patList = (await (
      await postMcp(
        { jsonrpc: '2.0', id: 4, method: 'tools/list' },
        { 'Mcp-Session-Id': patSid, Authorization: `Bearer ${RAW_PAT_ACCT}` },
      )
    ).json()) as { result: { tools: Array<{ name: string }> } };

    expect(patList.result.tools.map((t) => t.name).sort()).toEqual([
      'compare_listings',
      'get_category_schema',
      'get_listing',
      'get_modes',
      'list_my_listings',
      'market_stats',
      'nearby_listings',
      'search_listings',
    ]);
  });

  it('enforces anonymous 30/hr cap (31st request returns 429 QUOTA_EXCEEDED)', async () => {
    const anonSid = await initSession({ 'X-Forwarded-For': '203.0.113.42' });
    // Advance past initialize's RPM slot so all 3 batches of 10 tools/call fit cleanly in 10 RPM
    redis.advanceTimeMs(61_000);
    let lastStatus = 0;
    let sawRateLimitLimit = '';

    for (let i = 1; i <= 31; i += 1) {
      // Advance simulated clock past the 10 RPM burst window between batches of 10 calls
      if (i > 1 && (i - 1) % 10 === 0) {
        redis.advanceTimeMs(61_000);
      }
      const resp = await postMcp(
        { jsonrpc: '2.0', id: i + 1, method: 'tools/call', params: { name: 'get_modes', arguments: {} } },
        { 'Mcp-Session-Id': anonSid, 'X-Forwarded-For': '203.0.113.42' },
      );
      lastStatus = resp.status;
      if (i === 1) {
        sawRateLimitLimit = resp.headers.get('ratelimit-limit') ?? '';
      }
      if (i <= 30) {
        expect(resp.status).toBe(200);
      } else {
        expect(resp.status).toBe(429);
        const body = (await resp.json()) as { error: { code: string } };
        expect(body.error.code).toBe('QUOTA_EXCEEDED');
      }
    }

    expect(sawRateLimitLimit).toBe('30');
    expect(lastStatus).toBe(429);
  });

  it('advertises PAT FREE tier 600/day limit and enforces instant eviction on revoke', async () => {
    const patSid = await initSession({ Authorization: `Bearer ${RAW_PAT_ACCT}` });
    const first = await postMcp(
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_modes', arguments: {} } },
      { 'Mcp-Session-Id': patSid, Authorization: `Bearer ${RAW_PAT_ACCT}` },
    );
    expect(first.status).toBe(200);
    expect(first.headers.get('ratelimit-limit')).toBe('600');
    // initialize is exempt (callCost=0), so 1st tools/call leaves 599
    expect(Number(first.headers.get('ratelimit-remaining'))).toBe(599);

    // Simulate DELETE /v1/me/api-tokens/:id -> mark revoked in repo + evict Redis cache immediately
    const tokenHash = hashPatToken(RAW_PAT_ACCT);
    patRepo.revokeByTokenHash(tokenHash);
    await evictPatAuthCache(redis, tokenHash);

    const afterRevoke = await postMcp(
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_modes', arguments: {} } },
      { 'Mcp-Session-Id': patSid, Authorization: `Bearer ${RAW_PAT_ACCT}` },
    );
    expect(afterRevoke.status).toBe(401);
    const errBody = (await afterRevoke.json()) as { error: { code: string } };
    expect(errBody.error.code).toBe('UNAUTHORIZED');
  });

  it('leaks zero exactLocation, phoneE164, email, or APPROXIMATE boundary across 50 repeated reads', async () => {
    const patSid = await initSession({ Authorization: `Bearer ${RAW_PAT_ACCT}` });
    const headers = {
      'Mcp-Session-Id': patSid,
      Authorization: `Bearer ${RAW_PAT_ACCT}`,
    };

    const calls: Array<{ name: string; args: Record<string, unknown> }> = [
      { name: 'search_listings', args: { mode: 'motors', limit: 10 } },
      { name: 'nearby_listings', args: { lat: 8.56, lng: 76.88, radiusKm: 5 } },
      { name: 'get_listing', args: { listingId: SEED_LISTING.publicCode } },
      { name: 'compare_listings', args: { listingIds: [SEED_LISTING.id, SEED_LISTING_2.id] } },
      { name: 'list_my_listings', args: { status: 'ALL' } },
    ];

    for (let i = 0; i < 50; i += 1) {
      const target = calls[i % calls.length]!;
      const resp = await postMcp(
        { jsonrpc: '2.0', id: i + 10, method: 'tools/call', params: { name: target.name, arguments: target.args } },
        headers,
      );
      expect(resp.status).toBe(200);
      const body = (await resp.json()) as {
        result: { isError: boolean; structuredContent: Record<string, unknown> };
      };
      expect(body.result.isError).toBe(false);

      assertNoLeakedPiiOrLocation(body.result.structuredContent, {
        knownExactCoords: [EXACT_COORD],
        precision: 'APPROXIMATE',
        minFuzzDistanceMeters: 200,
      });
    }
  });
});
