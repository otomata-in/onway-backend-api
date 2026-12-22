import { Writable } from 'node:stream';
import { createLogger } from '@sellox/config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  InMemoryMcpRedis,
  InMemoryPatTokenRepository,
  McpToolRegistry,
  type McpServerInstance,
  createMcpHttpServer,
  hashPatToken,
} from '../../src/index.js';
import {
  type McpRawListingRecord,
  type McpReadToolsDataSource,
  PHASE2_GUARDED_TOOL_SPECS,
  registerPhase1McpTools,
} from '../../src/tools/registry.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const RAW_PAT = 'sx_pat_contract_SecretContractToken0123456789ab';

const SAMPLE_LISTING: McpRawListingRecord = {
  id: '22222222-2222-4222-8222-222222222222',
  publicCode: 'SX-CTR001',
  sellerId: USER_ID,
  modeKey: 'real_estate',
  categoryKey: 'real_estate.land',
  listingType: 'SALE',
  status: 'ACTIVE',
  title: '5 Cent Plot in Kazhakkoottam',
  description: 'Residential plot with tar road access',
  priceInr: 4_000_000,
  negotiable: true,
  openToExchange: false,
  condition: null,
  fairPriceVerdict: 'FAIR',
  attributes: { area_value: 5, area_unit: 'cents', road_access: true },
  localityName: 'Kazhakkoottam',
  district: 'Thiruvananthapuram',
  publicLat: 8.5718,
  publicLng: 76.8742,
  locationPrecision: 'APPROXIMATE',
  approxRadiusMeters: 400,
  hasBoundary: true,
  distanceMeters: 900,
  mediaCount: 2,
  isPromoted: false,
  seller: {
    id: USER_ID,
    displayName: 'Meera S.',
    verifications: ['PHONE'],
    ratingAvg: 4.9,
    isProSeller: false,
  },
  publishedAt: '2026-12-10T09:00:00.000Z',
  expiresAt: '2027-02-08T09:00:00.000Z',
};

const SAMPLE_LISTING_2: McpRawListingRecord = {
  ...SAMPLE_LISTING,
  id: '33333333-3333-4333-8333-333333333333',
  publicCode: 'SX-CTR002',
  title: '4 Cent Plot in Kulathoor',
  priceInr: 3_200_000,
};

function createSilentLogger() {
  const sink = new Writable({
    write(_chunk, _enc, cb) {
      cb();
    },
  });
  return createLogger({
    service: 'sellox-mcp-contracts-test',
    env: 'test',
    level: 'info',
    destination: sink,
  });
}

function createContractDataSource(): McpReadToolsDataSource {
  return {
    async listModes() {
      return [
        {
          key: 'real_estate',
          nameEn: 'Real Estate',
          nameMl: 'റിയൽ എസ്റ്റേറ്റ്',
          themePrimary: '#059669',
          defaultRadiusKm: 10,
          enabled: true,
          isVirtual: false,
          categories: [{ key: 'real_estate.land', nameEn: 'Land / Plots', nameMl: 'ഭൂമി / പ്ലോട്ടുകൾ' }],
        },
      ];
    },
    async getCategorySchema({ categoryKey }) {
      return categoryKey === 'real_estate.land'
        ? {
            categoryKey: 'real_estate.land',
            modeKey: 'real_estate',
            schemaVersion: 1,
            name: { en: 'Land / Plots', ml: 'ഭൂമി / പ്ലോട്ടുകൾ' },
            allowedListingTypes: ['SALE'],
            requiresCondition: false,
            supportsBoundary: true,
            fairPriceModelKey: 'real_estate.land.v1',
            fields: [{ key: 'area_value', type: 'number', requiredForPublish: true }],
            filterableFacets: ['road_access'],
          }
        : null;
    },
    async searchListings() {
      return { items: [SAMPLE_LISTING], nextCursor: null, hasMore: false, totalApprox: 1 };
    },
    async nearbyListings() {
      return { items: [SAMPLE_LISTING], nextCursor: null, hasMore: false, totalApprox: 1 };
    },
    async getListing() {
      return SAMPLE_LISTING;
    },
    async getListingsByIds() {
      return [SAMPLE_LISTING, SAMPLE_LISTING_2];
    },
    async getMarketStats() {
      return {
        categoryKey: 'real_estate.land',
        areaLabel: 'Kazhakkoottam',
        windowDays: 90,
        insufficientSample: false,
        activeCount: 10,
        soldCount: 4,
        p25PriceInr: 3_500_000,
        medianPriceInr: 4_000_000,
        p75PriceInr: 4_500_000,
        avgDaysOnMarket: 24,
        pricePerUnit: { unit: 'cent', p25: 700_000, median: 800_000, p75: 900_000 },
      };
    },
    async listMyListings() {
      return {
        quota: { activeUsed: 1, activeLimit: 20, draftCount: 0 },
        items: [SAMPLE_LISTING],
        nextCursor: null,
        hasMore: false,
      };
    },
  };
}

describe('P1-QA-04 — MCP Protocol & Schema Contract Tests (12 §4 #5)', () => {
  let server: McpServerInstance;
  let baseUrl: string;

  beforeEach(async () => {
    const redis = new InMemoryMcpRedis();
    const patRepo = new InMemoryPatTokenRepository();
    patRepo.upsertRecord({
      id: 'tok_ctr',
      userId: USER_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Contract Test PAT',
      tokenPrefix: 'sx_pat_con',
      tokenHash: hashPatToken(RAW_PAT),
      scopes: ['listings:read', 'market:read', 'account:read'],
      quotaTier: 'FREE',
      expiresAt: null,
      revokedAt: null,
      user: { id: USER_ID, status: 'ACTIVE', quotaTier: 'FREE', deletedAt: null },
    });

    const registry = new McpToolRegistry();
    registerPhase1McpTools(registry, { dataSource: createContractDataSource() });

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

  it('snapshots initialize serverInfo.name === "sellox" and capabilities', async () => {
    const resp = await postMcp({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
    expect(resp.status).toBe(200);
    expect(resp.headers.get('mcp-session-id')).toBeTruthy();

    const body = (await resp.json()) as {
      jsonrpc: string;
      result: { serverInfo: { name: string; version: string }; capabilities: Record<string, unknown> };
    };
    expect(body.jsonrpc).toBe('2.0');
    expect(body.result.serverInfo.name).toBe('sellox');
    expect(body.result.capabilities).toBeDefined();
  });

  it('declares valid object inputSchema and non-empty descriptions for all 7+1 Phase 1 tools', async () => {
    const initResp = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { Authorization: `Bearer ${RAW_PAT}` },
    );
    const sid = initResp.headers.get('mcp-session-id') ?? '';

    const listResp = await postMcp(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      { 'Mcp-Session-Id': sid, Authorization: `Bearer ${RAW_PAT}` },
    );
    const body = (await listResp.json()) as {
      result: {
        tools: Array<{
          name: string;
          description: string;
          inputSchema: { type: string };
          outputSchema?: Record<string, unknown>;
        }>;
      };
    };

    expect(body.result.tools).toHaveLength(8);
    for (const tool of body.result.tools) {
      expect(tool.description.length).toBeGreaterThan(10);
      expect(tool.inputSchema.type).toBe('object');
    }

    // No Phase 2/3 guarded tool may appear in tools/list when FEATURE_MCP_WRITES=false
    const visibleNames = new Set(body.result.tools.map((t) => t.name));
    for (const guarded of PHASE2_GUARDED_TOOL_SPECS) {
      expect(visibleNames.has(guarded.name)).toBe(false);
    }
  });

  it('populates both content text and structuredContent on every Phase 1 read tool call', async () => {
    const initResp = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { Authorization: `Bearer ${RAW_PAT}` },
    );
    const sid = initResp.headers.get('mcp-session-id') ?? '';
    const headers = { 'Mcp-Session-Id': sid, Authorization: `Bearer ${RAW_PAT}` };

    const invocations: Array<{ name: string; args: Record<string, unknown> }> = [
      { name: 'get_modes', args: {} },
      { name: 'get_category_schema', args: { categoryKey: 'real_estate.land' } },
      { name: 'search_listings', args: { mode: 'real_estate' } },
      { name: 'nearby_listings', args: { lat: 8.56, lng: 76.88, radiusKm: 5 } },
      { name: 'get_listing', args: { listingId: SAMPLE_LISTING.publicCode } },
      { name: 'compare_listings', args: { listingIds: [SAMPLE_LISTING.id, SAMPLE_LISTING_2.id] } },
      { name: 'market_stats', args: { categoryKey: 'real_estate.land' } },
      { name: 'list_my_listings', args: { status: 'ALL' } },
    ];

    for (let i = 0; i < invocations.length; i += 1) {
      const inv = invocations[i]!;
      const resp = await postMcp(
        { jsonrpc: '2.0', id: i + 10, method: 'tools/call', params: { name: inv.name, arguments: inv.args } },
        headers,
      );
      expect(resp.status).toBe(200);
      const body = (await resp.json()) as {
        result: {
          isError: boolean;
          content: Array<{ type: string; text: string }>;
          structuredContent: Record<string, unknown>;
        };
      };
      expect(body.result.isError).toBe(false);
      expect(body.result.content.length).toBeGreaterThanOrEqual(1);
      expect(body.result.content[0]?.type).toBe('text');
      expect(body.result.content[0]?.text.length).toBeGreaterThan(0);
      expect(typeof body.result.structuredContent).toBe('object');
      expect(body.result.structuredContent).not.toBeNull();
    }
  });
});
