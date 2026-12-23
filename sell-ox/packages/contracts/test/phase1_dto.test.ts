import { describe, expect, it } from 'vitest';
import {
  MAX_SAVED_SEARCHES_FREE,
  MAX_SAVED_SEARCHES_PRO,
  CreatePatTokenBodySchema,
  CreateReportBodySchema,
  CreateSavedSearchBodySchema,
  EmailVerificationRequestBodySchema,
  MapViewportQuerySchema,
  PHASE1_MCP_READ_SCOPES,
  PublicUserProfileDtoSchema,
  SendMessageBodySchema,
  buildOpenApiDocument,
} from '../src/index.js';

const UUID = '3f2b8c1e-5a4d-4b6e-9c7a-1d2e3f4a5b6c';

describe('Phase 1 DTO validation', () => {
  it('limits PAT scopes to the three Phase 1 read scopes', () => {
    expect([...PHASE1_MCP_READ_SCOPES]).toEqual(['listings:read', 'market:read', 'account:read']);
    expect(
      CreatePatTokenBodySchema.safeParse({
        name: 'Claude',
        scopes: ['listings:read', 'market:read'],
      }).success,
    ).toBe(true);
    for (const scope of ['listings:write', 'offers:write', 'chats:read']) {
      expect(CreatePatTokenBodySchema.safeParse({ name: 'Claude', scopes: [scope] }).success).toBe(
        false,
      );
    }
    expect(CreatePatTokenBodySchema.safeParse({ name: 'Claude', scopes: [] }).success).toBe(false);
  });

  it('keeps saved-search quota at 25 free / 100 pro', () => {
    expect(MAX_SAVED_SEARCHES_FREE).toBe(25);
    expect(MAX_SAVED_SEARCHES_PRO).toBe(100);
  });

  it('validates saved-search bodies', () => {
    const ok = CreateSavedSearchBodySchema.safeParse({
      name: 'Kochi bikes',
      modeKey: 'motors',
      center: { lat: 9.93, lng: 76.26 },
      radiusKm: 10,
    });
    expect(ok.success).toBe(true);
    expect(
      CreateSavedSearchBodySchema.safeParse({
        name: 'x',
        modeKey: 'motors',
      }).success,
    ).toBe(false);
    expect(
      CreateSavedSearchBodySchema.safeParse({
        name: 'x',
        modeKey: 'motors',
        center: { lat: 9.93, lng: 76.26 },
      }).success,
    ).toBe(false);
  });

  it('validates map viewport queries', () => {
    const bad = MapViewportQuerySchema.safeParse({
      bbox: '77,10,76,9',
      zoom: 12,
    });
    expect(bad.success).toBe(false);
    expect(MapViewportQuerySchema.safeParse({ bbox: 'garbage', zoom: 12 }).success).toBe(false);
  });

  it('validates messages, reports, and email verification bodies', () => {
    expect(SendMessageBodySchema.safeParse({ body: 'Hello' }).success).toBe(true);
    expect(SendMessageBodySchema.safeParse({ type: 'TEXT' }).success).toBe(false);
    expect(SendMessageBodySchema.safeParse({ type: 'IMAGE' }).success).toBe(false);
    expect(
      CreateReportBodySchema.safeParse({
        targetType: 'LISTING',
        targetId: 'not-a-uuid',
        reason: 'SPAM',
      }).success,
    ).toBe(false);
    expect(EmailVerificationRequestBodySchema.safeParse({ email: 'nope' }).success).toBe(false);
    expect(EmailVerificationRequestBodySchema.safeParse({ email: 'a@b.in' }).success).toBe(true);
  });

  it('rejects unknown/PII-carrying public profile shape gracefully', () => {
    const keys = Object.keys(PublicUserProfileDtoSchema.shape);
    for (const forbidden of ['phone', 'phoneE164', 'email', 'location']) {
      expect(keys).not.toContain(forbidden);
    }
    expect(UUID).toBeTruthy();
  });
});

type JsonObj = Record<string, unknown>;

function collectPropertyNames(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) {
    node.forEach((n) => collectPropertyNames(n, out));
    return;
  }
  if (node && typeof node === 'object') {
    const obj = node as JsonObj;
    if (obj['properties'] && typeof obj['properties'] === 'object') {
      Object.keys(obj['properties'] as JsonObj).forEach((k) => out.add(k));
    }
    Object.values(obj).forEach((v) => collectPropertyNames(v, out));
  }
}

describe('Phase 1 OpenAPI registration', () => {
  const doc = buildOpenApiDocument() as unknown as {
    paths: Record<string, JsonObj>;
    components: { schemas: Record<string, unknown> };
  };

  const routes: Array<[string, string]> = [
    ['get', '/v1/map/listings'],
    ['get', '/v1/search'],
    ['get', '/v1/feed'],
    ['post', '/v1/search/parse'],
    ['get', '/v1/intel/market-stats'],
    ['get', '/v1/conversations'],
    ['post', '/v1/conversations'],
    ['get', '/v1/conversations/{id}'],
    ['get', '/v1/conversations/{id}/messages'],
    ['post', '/v1/conversations/{id}/messages'],
    ['post', '/v1/conversations/{id}/read'],
    ['get', '/v1/watchlist'],
    ['put', '/v1/watchlist/{listingId}'],
    ['delete', '/v1/watchlist/{listingId}'],
    ['get', '/v1/saved-searches'],
    ['post', '/v1/saved-searches'],
    ['patch', '/v1/saved-searches/{id}'],
    ['delete', '/v1/saved-searches/{id}'],
    ['get', '/v1/notifications'],
    ['post', '/v1/notifications/read'],
    ['get', '/v1/notifications/unread-count'],
    ['get', '/v1/users/{id}'],
    ['get', '/v1/users/{id}/listings'],
    ['post', '/v1/reports'],
    ['post', '/v1/users/{id}/block'],
    ['delete', '/v1/users/{id}/block'],
    ['get', '/v1/me/blocks'],
    ['post', '/v1/grievances'],
    ['post', '/v1/verification/email/request'],
    ['post', '/v1/verification/email/verify'],
    ['get', '/v1/me/api-tokens'],
    ['post', '/v1/me/api-tokens'],
    ['delete', '/v1/me/api-tokens/{id}'],
    ['get', '/v1/me/mcp-activity'],
    ['get', '/v1/me/mcp-status'],
    ['get', '/v1/admin/moderation/queue'],
    ['post', '/v1/admin/listings/{id}/moderate'],
    ['post', '/v1/admin/users/{id}/suspend'],
    ['get', '/v1/admin/metrics'],
  ];

  it.each(routes)('registers %s %s', (method, path) => {
    expect(doc.paths[path], `missing path ${path}`).toBeDefined();
    expect(doc.paths[path]?.[method], `missing ${method} ${path}`).toBeDefined();
  });

  it('retains Phase 0 routes', () => {
    for (const p of ['/v1/auth/otp/request', '/v1/me', '/v1/listings', '/v1/modes']) {
      expect(doc.paths[p]).toBeDefined();
    }
  });

  it('exposes no private location / PII property in response DTO components', () => {
    const forbidden = new Set([
      'location',
      'exactLocation',
      'exact_location',
      'phone',
      'phoneE164',
      'phone_e164',
      'tokenHash',
    ]);
    const offenders: string[] = [];
    for (const [name, schema] of Object.entries(doc.components.schemas)) {
      // NL parse echoes a geocoded public locality the user typed, not a listing location.
      if (name === 'NlParsedFiltersDto') continue;
      // Skip request input schemas (e.g. CreateListingDraftBody, BatchListingDraftItem).
      if (/(Body|Request|Query|Param)$/.test(name) || name === 'BatchListingDraftItem') continue;
      const props = new Set<string>();
      collectPropertyNames(schema, props);
      for (const p of props) {
        if (forbidden.has(p)) offenders.push(`${name}.${p}`);
        // `email` allowed only on non-public auth/profile-owner DTOs.
        if (
          p === 'email' &&
          /Public|Map|Search|Feed|Conversation|Seller|Moderation|McpAudit/.test(name)
        ) {
          offenders.push(`${name}.${p}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
