import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MapPinDto } from '@sellox/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_EXPLORE_ZOOM,
  MIN_EXPLORE_ZOOM,
  computePinScaleForZoom,
  computePolygonCentroidAndArea,
  computeZoomForRadiusKm,
  haversineDistanceKm,
  layoutMapPinsForZoom,
  projectGeoToViewport,
} from '../src/app/explore/page';
import {
  ConsumerApiError,
  batchCreateListingDrafts,
  bulkListingAction,
  deleteNotification,
  fetchAreaHeatmap,
  fetchDealerStatus,
  fetchGovtIdStatus,
  fetchMyLeads,
  fetchNotifications,
  fetchPriceEstimate,
  fetchPriceTrend,
  fetchSellerAnalytics,
  fetchUnreadNotificationCount,
  initGovtIdKyc,
  markNotificationsRead,
  requestPhoneLinkOtp,
  submitDealerVerification,
  verifyPhoneLinkOtp,
  writeWebSession,
} from '../src/lib/consumerApi';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(TEST_DIR, '..');

function readWebFile(relPath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relPath), 'utf8');
}

interface CapturedRequest {
  readonly url: URL;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: unknown;
}

function createMockWindow() {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<() => void>>();

  const localStorage = {
    getItem(key: string): string | null {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
  };

  const mockWindow = {
    localStorage,
    addEventListener(event: string, cb: () => void) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(cb);
    },
    removeEventListener(event: string, cb: () => void) {
      listeners.get(event)?.delete(cb);
    },
    dispatchEvent(event: { type?: string }) {
      const type = event?.type;
      if (type && listeners.has(type)) {
        for (const cb of listeners.get(type)!) cb();
      }
      return true;
    },
  };

  return mockWindow;
}

function makeSamplePin(
  overrides: Partial<MapPinDto> & { readonly listingId: string },
): MapPinDto {
  return {
    listingId: overrides.listingId,
    publicCode: overrides.publicCode ?? `SX-${overrides.listingId.toUpperCase()}`,
    modeKey: overrides.modeKey ?? 'real_estate',
    categoryKey: overrides.categoryKey ?? 'real_estate.plots_land',
    listingType: overrides.listingType ?? 'SALE',
    title: overrides.title ?? `Sample Listing ${overrides.listingId}`,
    priceInr: overrides.priceInr ?? 4_500_000,
    shortPrice: overrides.shortPrice ?? '₹45L',
    thumbnailUrl: overrides.thumbnailUrl ?? null,
    publicLocation: overrides.publicLocation ?? { lat: 10.0159, lng: 76.3419 },
    locationPrecision: overrides.locationPrecision ?? 'APPROXIMATE',
    hasBoundary: overrides.hasBoundary ?? false,
    boundary: overrides.boundary ?? null,
    isPromoted: overrides.isPromoted ?? false,
    priceVerdict: overrides.priceVerdict ?? 'FAIR',
    isNewSince: overrides.isNewSince ?? false,
  };
}

describe('@sellox/web — consumerApi.ts Phase 1 & Broker Pro Helpers', () => {
  const captured: CapturedRequest[] = [];
  const TEST_ACCESS_TOKEN = 'eyJ.test-broker-pro-jwt.sig';

  beforeEach(() => {
    captured.length = 0;

    const mockWindow = createMockWindow();
    vi.stubGlobal('window', mockWindow);
    vi.stubGlobal(
      'CustomEvent',
      class MockCustomEvent {
        readonly type: string;
        constructor(type: string) {
          this.type = type;
        }
      },
    );

    writeWebSession({
      accessToken: TEST_ACCESS_TOKEN,
      refreshToken: 'refresh-token-unit-test',
      user: {
        id: 'user-broker-001',
        displayName: 'Kochi Estates Pro',
        phoneVerified: true,
        emailVerified: true,
        role: 'USER',
      },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const rawUrl = String(input);
        const url = new URL(rawUrl, 'http://localhost');
        const method = (init?.method ?? 'GET').toUpperCase();
        const headers: Record<string, string> = {};
        if (init?.headers && typeof init.headers === 'object') {
          for (const [k, v] of Object.entries(
            init.headers as Record<string, string>,
          )) {
            headers[k] = v;
          }
        }
        const parsedBody =
          typeof init?.body === 'string' && init.body.length > 0
            ? JSON.parse(init.body)
            : undefined;

        captured.push({ url, method, headers, body: parsedBody });

        return new Response(
          JSON.stringify({
            data: {
              ok: true,
              path: url.pathname,
              method,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls notification helpers with exact HTTP methods, paths, query params, JSON bodies, and Bearer auth', async () => {
    await fetchUnreadNotificationCount();
    expect(captured[0]?.method).toBe('GET');
    expect(captured[0]?.url.pathname).toBe('/v1/notifications/unread-count');
    expect(captured[0]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await fetchNotifications({
      unreadOnly: true,
      limit: 25,
      cursor: 'cur_abc',
      type: 'OFFER_RECEIVED',
    });
    expect(captured[1]?.method).toBe('GET');
    expect(captured[1]?.url.pathname).toBe('/v1/notifications');
    expect(captured[1]?.url.searchParams.get('unreadOnly')).toBe('true');
    expect(captured[1]?.url.searchParams.get('limit')).toBe('25');
    expect(captured[1]?.url.searchParams.get('cursor')).toBe('cur_abc');
    expect(captured[1]?.url.searchParams.get('type')).toBe('OFFER_RECEIVED');
    expect(captured[1]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await markNotificationsRead({ notificationIds: ['notif-1', 'notif-2'] });
    expect(captured[2]?.method).toBe('POST');
    expect(captured[2]?.url.pathname).toBe('/v1/notifications/read');
    expect(captured[2]?.body).toEqual({
      notificationIds: ['notif-1', 'notif-2'],
    });
    expect(captured[2]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
    expect(captured[2]?.headers['Idempotency-Key']).toBeTruthy();

    await markNotificationsRead({ all: true });
    expect(captured[3]?.method).toBe('POST');
    expect(captured[3]?.url.pathname).toBe('/v1/notifications/read');
    expect(captured[3]?.body).toEqual({ all: true });

    await deleteNotification('notif/special 42');
    expect(captured[4]?.method).toBe('DELETE');
    expect(captured[4]?.url.pathname).toBe('/v1/notifications/notif%2Fspecial%2042');
    expect(captured[4]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
  });

  it('calls phone, DigiLocker Govt ID, and dealer GST/RERA verification helpers with exact payloads and Bearer auth', async () => {
    await requestPhoneLinkOtp('+919876543210');
    expect(captured[0]?.method).toBe('POST');
    expect(captured[0]?.url.pathname).toBe('/v1/verification/phone/request');
    expect(captured[0]?.body).toEqual({ phone: '+919876543210' });
    expect(captured[0]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await verifyPhoneLinkOtp('chal-123', '654321');
    expect(captured[1]?.method).toBe('POST');
    expect(captured[1]?.url.pathname).toBe('/v1/verification/phone/verify');
    expect(captured[1]?.body).toEqual({
      challengeId: 'chal-123',
      otp: '654321',
    });

    await fetchGovtIdStatus();
    expect(captured[2]?.method).toBe('GET');
    expect(captured[2]?.url.pathname).toBe('/v1/verification/govt-id/status');
    expect(captured[2]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await initGovtIdKyc({
      documentType: 'DIGILOCKER',
      redirectReturnUrl: 'https://onwaymarket.in/me?kyc=callback',
    });
    expect(captured[3]?.method).toBe('POST');
    expect(captured[3]?.url.pathname).toBe('/v1/verification/govt-id/init');
    expect(captured[3]?.body).toEqual({
      documentType: 'DIGILOCKER',
      redirectReturnUrl: 'https://onwaymarket.in/me?kyc=callback',
      consentGranted: true,
    });

    await fetchDealerStatus();
    expect(captured[4]?.method).toBe('GET');
    expect(captured[4]?.url.pathname).toBe('/v1/verification/dealer/status');
    expect(captured[4]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await submitDealerVerification({
      businessName: 'Malabar Realty LLP',
      gstin: '32ABCDE1234F1Z5',
      reraNumber: 'K-RERA/AG/0042/2026',
    });
    expect(captured[5]?.method).toBe('POST');
    expect(captured[5]?.url.pathname).toBe('/v1/verification/dealer/submit');
    expect(captured[5]?.body).toEqual({
      businessName: 'Malabar Realty LLP',
      gstin: '32ABCDE1234F1Z5',
      reraNumber: 'K-RERA/AG/0042/2026',
    });
    expect(captured[5]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
  });

  it('calls Broker Pro leads, bulk action, batch draft, and seller analytics helpers accurately', async () => {
    await fetchMyLeads({ stage: 'OFFER', limit: 40, cursor: 'lead_cur_2' });
    expect(captured[0]?.method).toBe('GET');
    expect(captured[0]?.url.pathname).toBe('/v1/me/leads');
    expect(captured[0]?.url.searchParams.get('stage')).toBe('OFFER');
    expect(captured[0]?.url.searchParams.get('limit')).toBe('40');
    expect(captured[0]?.url.searchParams.get('cursor')).toBe('lead_cur_2');
    expect(captured[0]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await bulkListingAction({
      listingIds: ['lst-1', 'lst-2'],
      action: 'ADJUST_PRICE',
      percentDelta: -5,
    });
    expect(captured[1]?.method).toBe('POST');
    expect(captured[1]?.url.pathname).toBe('/v1/listings/bulk-action');
    expect(captured[1]?.body).toEqual({
      listingIds: ['lst-1', 'lst-2'],
      action: 'ADJUST_PRICE',
      percentDelta: -5,
    });
    expect(captured[1]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
    expect(captured[1]?.headers['Idempotency-Key']).toBeTruthy();

    const draftItems = [
      {
        modeKey: 'real_estate',
        categoryKey: 'real_estate.plots_land',
        title: '10 Cent Corner Plot Kakkanad',
        priceInr: 12_000_000,
      },
    ];
    await batchCreateListingDrafts(draftItems);
    expect(captured[2]?.method).toBe('POST');
    expect(captured[2]?.url.pathname).toBe('/v1/listings/batch-draft');
    expect(captured[2]?.body).toEqual({ items: draftItems });
    expect(captured[2]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await fetchSellerAnalytics({
      window: '90d',
      mode: 'real_estate',
      listingId: 'lst-9',
    });
    expect(captured[3]?.method).toBe('GET');
    expect(captured[3]?.url.pathname).toBe('/v1/me/analytics');
    expect(captured[3]?.url.searchParams.get('window')).toBe('90d');
    expect(captured[3]?.url.searchParams.get('mode')).toBe('real_estate');
    expect(captured[3]?.url.searchParams.get('listingId')).toBe('lst-9');
    expect(captured[3]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
  });

  it('calls Market Intel heatmap, price estimate, and price trend helpers with exact query strings', async () => {
    await fetchAreaHeatmap({
      bbox: '76.18,9.85,76.42,10.10',
      mode: 'real_estate',
      categoryKey: 'real_estate.plots_land',
      listingType: 'SALE',
      metric: 'MEDIAN_PRICE',
      resolution: 8,
    });
    expect(captured[0]?.method).toBe('GET');
    expect(captured[0]?.url.pathname).toBe('/v1/map/heatmap');
    expect(captured[0]?.url.searchParams.get('bbox')).toBe(
      '76.18,9.85,76.42,10.10',
    );
    expect(captured[0]?.url.searchParams.get('modeKey')).toBe('real_estate');
    expect(captured[0]?.url.searchParams.get('categoryKey')).toBe(
      'real_estate.plots_land',
    );
    expect(captured[0]?.url.searchParams.get('listingType')).toBe('SALE');
    expect(captured[0]?.url.searchParams.get('metric')).toBe('MEDIAN_PRICE');
    expect(captured[0]?.url.searchParams.get('resolution')).toBe('8');
    expect(captured[0]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );

    await fetchPriceEstimate({
      mode: 'real_estate',
      categoryKey: 'real_estate.residential_apartments',
      listingType: 'SALE',
      askingPriceInr: 8_800_000,
      point: { lat: 10.0159, lng: 76.3419 },
      district: 'Ernakulam',
      radiusKm: 10,
      windowDays: 90,
      areaSqft: 1650,
    });
    expect(captured[1]?.method).toBe('GET');
    expect(captured[1]?.url.pathname).toBe('/v1/intel/price-estimate');
    expect(captured[1]?.url.searchParams.get('modeKey')).toBe('real_estate');
    expect(captured[1]?.url.searchParams.get('categoryKey')).toBe(
      'real_estate.residential_apartments',
    );
    expect(captured[1]?.url.searchParams.get('askingPriceInr')).toBe('8800000');
    expect(captured[1]?.url.searchParams.get('lat')).toBe('10.0159');
    expect(captured[1]?.url.searchParams.get('lng')).toBe('76.3419');
    expect(captured[1]?.url.searchParams.get('district')).toBe('Ernakulam');
    expect(captured[1]?.url.searchParams.get('radiusKm')).toBe('10');
    expect(captured[1]?.url.searchParams.get('windowDays')).toBe('90');
    expect(captured[1]?.url.searchParams.get('areaSqft')).toBe('1650');

    await fetchPriceTrend({
      categoryKey: 'motors.cars',
      listingType: 'SALE',
      district: 'Bengaluru Urban',
      months: 12,
      granularity: 'MONTH',
    });
    expect(captured[2]?.method).toBe('GET');
    expect(captured[2]?.url.pathname).toBe('/v1/intel/price-trend');
    expect(captured[2]?.url.searchParams.get('categoryKey')).toBe('motors.cars');
    expect(captured[2]?.url.searchParams.get('listingType')).toBe('SALE');
    expect(captured[2]?.url.searchParams.get('district')).toBe(
      'Bengaluru Urban',
    );
    expect(captured[2]?.url.searchParams.get('months')).toBe('12');
    expect(captured[2]?.url.searchParams.get('granularity')).toBe('MONTH');
    expect(captured[2]?.headers['Authorization']).toBe(
      `Bearer ${TEST_ACCESS_TOKEN}`,
    );
  });

  it('surfaces structured ConsumerApiError on non-2xx API error envelopes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid GSTIN format',
              details: [{ field: 'gstin' }],
            },
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(
      submitDealerVerification({
        businessName: 'Test Agency',
        gstin: 'BAD',
      }),
    ).rejects.toMatchObject({
      name: 'ConsumerApiError',
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid GSTIN format',
    });

    await expect(
      submitDealerVerification({
        businessName: 'Test Agency',
        gstin: 'BAD',
      }),
    ).rejects.toBeInstanceOf(ConsumerApiError);
  });
});

describe('@sellox/web — Explore Map Pure Math & Non-Overlapping Pin Layout', () => {
  it('computes monotonically non-decreasing zoom-responsive pin scales across z=5..16', () => {
    expect(computePinScaleForZoom(5)).toBe(0.74);
    expect(computePinScaleForZoom(9)).toBe(0.74);
    expect(computePinScaleForZoom(10)).toBe(0.8);
    expect(computePinScaleForZoom(11)).toBe(0.85);
    expect(computePinScaleForZoom(12)).toBe(0.89);
    expect(computePinScaleForZoom(13)).toBe(0.93);
    expect(computePinScaleForZoom(14)).toBe(1.0);
    expect(computePinScaleForZoom(16)).toBe(1.0);

    let prev = 0;
    for (let z = MIN_EXPLORE_ZOOM; z <= MAX_EXPLORE_ZOOM; z += 1) {
      const s = computePinScaleForZoom(z);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it('lays out clustered pins with zero overlapping bounding boxes and exact anchor coordinates', () => {
    const center = { lat: 10.0159, lng: 76.3419 };
    const widthPx = 900;
    const heightPx = 600;
    const zoom = 13;

    // 6 pins stacked at the exact same coordinate + 2 very close neighbors
    const pins: MapPinDto[] = [
      makeSamplePin({ listingId: 'p1', shortPrice: '₹45L', publicLocation: center }),
      makeSamplePin({ listingId: 'p2', shortPrice: '₹62L', publicLocation: center, isPromoted: true }),
      makeSamplePin({ listingId: 'p3', shortPrice: '₹1.15Cr', publicLocation: center }),
      makeSamplePin({ listingId: 'p4', shortPrice: '₹38L', publicLocation: center }),
      makeSamplePin({ listingId: 'p5', shortPrice: '₹88L', publicLocation: center }),
      makeSamplePin({ listingId: 'p6', shortPrice: '₹52L', publicLocation: center }),
      makeSamplePin({
        listingId: 'p7',
        shortPrice: '₹74L',
        publicLocation: { lat: center.lat + 0.0005, lng: center.lng + 0.0005 },
      }),
      makeSamplePin({
        listingId: 'p8',
        shortPrice: '₹29L',
        publicLocation: { lat: center.lat - 0.0004, lng: center.lng - 0.0004 },
      }),
    ];

    const laidOutNone = layoutMapPinsForZoom(pins, center, zoom, widthPx, heightPx, null);
    const laidOut = layoutMapPinsForZoom(pins, center, zoom, widthPx, heightPx, 'p4');
    const laidOutP1 = layoutMapPinsForZoom(pins, center, zoom, widthPx, heightPx, 'p1');
    expect(laidOut).toHaveLength(pins.length);

    // Promoted pin ('p2') is placed first and stays undisplaced at its anchor
    expect(laidOut[0]?.pin.listingId).toBe('p2');
    expect(laidOut[0]?.displaced).toBe(false);

    // Selection-invariance: selecting any pin keeps every pin at the exact same (labelX, labelY)
    for (let i = 0; i < laidOut.length; i += 1) {
      expect(laidOut[i]?.pin.listingId).toBe(laidOutNone[i]?.pin.listingId);
      expect(laidOut[i]?.labelX).toBe(laidOutNone[i]?.labelX);
      expect(laidOut[i]?.labelY).toBe(laidOutNone[i]?.labelY);
      expect(laidOut[i]?.labelX).toBe(laidOutP1[i]?.labelX);
      expect(laidOut[i]?.labelY).toBe(laidOutP1[i]?.labelY);
    }

    // Every pin preserves its exact projected anchor coordinate and scale
    const expectedScale = computePinScaleForZoom(zoom);
    for (const item of laidOut) {
      const expectedAnchor = projectGeoToViewport(
        item.pin.publicLocation,
        center,
        zoom,
        widthPx,
        heightPx,
      );
      expect(item.anchorX).toBeCloseTo(expectedAnchor.x, 5);
      expect(item.anchorY).toBeCloseTo(expectedAnchor.y, 5);
      expect(item.scale).toBe(expectedScale);
    }

    // Verify pairwise zero-overlap invariant across all laid-out callout boxes
    for (let i = 0; i < laidOut.length; i += 1) {
      const a = laidOut[i]!;
      const aLeft = a.labelX - a.width / 2;
      const aRight = a.labelX + a.width / 2;
      const aTop = a.labelY - a.height / 2;
      const aBottom = a.labelY + a.height / 2;

      for (let j = i + 1; j < laidOut.length; j += 1) {
        const b = laidOut[j]!;
        const bLeft = b.labelX - b.width / 2;
        const bRight = b.labelX + b.width / 2;
        const bTop = b.labelY - b.height / 2;
        const bBottom = b.labelY + b.height / 2;

        const overlaps =
          aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
        expect(overlaps).toBe(false);
      }
    }

    // At least the colliding peers must have been displaced with leader lines
    expect(laidOut.some((item) => item.displaced)).toBe(true);
  });

  it('computes accurate Haversine distances, radius-to-zoom fitting, and polygon centroid/area', () => {
    const kochi = { lat: 10.0159, lng: 76.3419 };
    const tvm = { lat: 8.5581, lng: 76.8816 };

    expect(haversineDistanceKm(kochi, kochi)).toBeCloseTo(0, 6);
    const d1 = haversineDistanceKm(kochi, tvm);
    const d2 = haversineDistanceKm(tvm, kochi);
    expect(d1).toBeCloseTo(d2, 6);
    // Kochi -> Thiruvananthapuram is ~172 km great-circle
    expect(d1).toBeGreaterThan(160);
    expect(d1).toBeLessThan(190);

    // Radius zoom fitting: larger radius => smaller or equal zoom, always clamped in [5, 16]
    const z2km = computeZoomForRadiusKm(kochi.lat, 2, 900, 600);
    const z10km = computeZoomForRadiusKm(kochi.lat, 10, 900, 600);
    const z100km = computeZoomForRadiusKm(kochi.lat, 100, 900, 600);
    expect(z2km).toBeGreaterThanOrEqual(z10km);
    expect(z10km).toBeGreaterThanOrEqual(z100km);
    expect(z2km).toBeLessThanOrEqual(MAX_EXPLORE_ZOOM);
    expect(z100km).toBeGreaterThanOrEqual(MIN_EXPLORE_ZOOM);

    // Polygon centroid & area
    const invalidPoly = computePolygonCentroidAndArea(
      {
        type: 'Polygon',
        coordinates: [[[76.34, 10.01], [76.35, 10.01]]],
      },
      kochi,
      15,
      800,
      500,
    );
    expect(invalidPoly).toBeNull();

    // ~20m x 20m plot (~400 sq.m ≈ 9.9 cents)
    const dLat = 0.00018;
    const dLng = 0.000182;
    const plotStats = computePolygonCentroidAndArea(
      {
        type: 'Polygon',
        coordinates: [
          [
            [kochi.lng - dLng / 2, kochi.lat - dLat / 2],
            [kochi.lng + dLng / 2, kochi.lat - dLat / 2],
            [kochi.lng + dLng / 2, kochi.lat + dLat / 2],
            [kochi.lng - dLng / 2, kochi.lat + dLat / 2],
            [kochi.lng - dLng / 2, kochi.lat - dLat / 2],
          ],
        ],
      },
      kochi,
      16,
      800,
      500,
    );
    expect(plotStats).not.toBeNull();
    expect(plotStats!.centroidX).toBeCloseTo(400, 0);
    expect(plotStats!.centroidY).toBeCloseTo(250, 0);
    expect(plotStats!.areaSqM).toBeGreaterThan(350);
    expect(plotStats!.areaSqM).toBeLessThan(450);
    expect(plotStats!.areaLabel).toContain('cents');
  });
});

describe('@sellox/web — Static Parity Contract Invariants (Phase 1 & Phase 2)', () => {
  it('globals.css defines dark-mode tokens and responsive layout utility classes', () => {
    const css = readWebFile('src/app/globals.css');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('.sx-explore-grid');
    expect(css).toContain('.sx-deals-grid');
    expect(css).toContain('.sx-broker-shell');
    expect(css).toContain('.sx-nav-mobile-drawer');
  });

  it('deals header wraps its actions instead of squeezing the listing title', () => {
    const css = readWebFile('src/app/globals.css');
    const page = readWebFile('src/app/deals/page.tsx');
    expect(css).toMatch(/\.sx-deal-header \{[^}]*flex-wrap: wrap/);
    expect(css).toMatch(/\.sx-deal-header-info \{[^}]*flex: 1 1 260px/);
    expect(css).toMatch(
      /@media \(max-width: 820px\) \{\s*\.sx-deal-header-info,\s*\.sx-deal-header-actions \{\s*flex: 1 1 100%/,
    );
    for (const cls of ['sx-deal-header', 'sx-deal-header-info', 'sx-deal-header-actions']) {
      expect(page).toContain(`className="${cls}"`);
    }
  });

  it('WebTopNav.tsx includes theme toggle, unread notification bell, and /broker target=_blank link', () => {
    const nav = readWebFile('src/components/WebTopNav.tsx');
    expect(nav).toContain('toggleTheme');
    expect(nav).toContain('sellox_theme');
    expect(nav).toContain('fetchUnreadNotificationCount');
    expect(nav).toContain('markNotificationsRead');
    expect(nav).toContain('href="/notifications"');
    expect(nav).toContain('href="/broker"');
    expect(nav).toContain('target="_blank"');
    expect(nav).toContain('Broker Pro');
  });

  it('sell/page.tsx includes external video link validation, 3 km privacy shift, OSM tiles, and AI mode-conflict banner', () => {
    const sell = readWebFile('src/app/sell/page.tsx');
    expect(sell).toContain('external_video_url');
    expect(sell).toContain('parseExternalVideoLink');
    expect(sell).toContain('3000');
    expect(sell).toContain('MAX_PRIVACY_OFFSET_METERS');
    expect(sell).toContain('https://tile.openstreetmap.org/');
    expect(sell).toContain('PendingAiModeConflict');
    expect(sell).toContain('data-testid="ai-mode-conflict-banner"');
  });

  it('listing/[id]/page.tsx and ListingInteractiveActions.tsx include OSM map card, external video card, and Ask AI strip', () => {
    const detail = readWebFile('src/app/listing/[id]/page.tsx');
    const actions = readWebFile('src/components/ListingInteractiveActions.tsx');

    expect(detail).toContain('buildDetailOsmMapModel');
    expect(detail).toContain('https://tile.openstreetmap.org/');
    expect(detail).toContain('resolveListingExternalVideo');
    expect(detail).toContain('data-testid="external-video-card"');
    expect(detail).toContain('external_video_url');
    expect(detail).toContain('<ListingInteractiveActions');

    expect(actions).toContain('getAskAiQuickChips');
    expect(actions).toContain('Ask AI about this listing');
    expect(actions).toContain('/assistant?listingId=');
  });

  it('assistant/page.tsx includes Suspense, localStorage persistence, 3-tier context window, and listingId scope chip', () => {
    const assistant = readWebFile('src/app/assistant/page.tsx');
    expect(assistant).toContain('<Suspense');
    expect(assistant).toContain('localStorage');
    expect(assistant).toContain('sellox_ai_sessions_index_v1');
    expect(assistant).toContain('buildEntityLedgerText');
    expect(assistant).toContain('compactSessionMemory');
    expect(assistant).toContain('buildThreeTierHistory');
    expect(assistant).toContain("searchParams.get('listingId')");
    expect(assistant).toContain('[Scoped Listing]');
  });

  it('me/page.tsx includes all 4 KYC verification flows (Phone, Email, DigiLocker, Dealer GST/RERA) and Broker Pro CTA', () => {
    const me = readWebFile('src/app/me/page.tsx');
    expect(me).toContain('/v1/verification/phone/request');
    expect(me).toContain('/v1/verification/phone/verify');
    expect(me).toContain('/v1/verification/email/request');
    expect(me).toContain('/v1/verification/email/verify');
    expect(me).toContain('/v1/verification/govt-id/status');
    expect(me).toContain('/v1/verification/govt-id/init');
    expect(me).toContain('DIGILOCKER');
    expect(me).toContain('/v1/verification/dealer/status');
    expect(me).toContain('/v1/verification/dealer/submit');
    expect(me).toContain('INDIAN_GSTIN_REGEX');
    expect(me).toContain('reraNumber');
    expect(me).toContain('href="/broker"');
    expect(me).toContain('target="_blank"');
  });

  it('notifications/page.tsx supports All/Unread filtering, mark read, mark all read, and delete', () => {
    const notif = readWebFile('src/app/notifications/page.tsx');
    expect(notif).toContain('fetchNotifications');
    expect(notif).toContain('markNotificationsRead');
    expect(notif).toContain('deleteNotification');
    expect(notif).toContain('sellox:notifications-updated');
  });

  it('broker/page.tsx includes all 6 workspace tabs, free broker plans, CSV & WhatsApp importers, bulk actions, Lead CRM, Market Intel, and MCP hub', () => {
    const broker = readWebFile('src/app/broker/page.tsx');

    // All 6 workspace tabs
    expect(broker).toContain(
      "type BrokerTab = 'dashboard' | 'inventory' | 'crm' | 'intel' | 'plans' | 'ai'",
    );

    // Both account types are free: no paid plan, no trial offer
    expect(broker).toContain('5 free ads every month');
    expect(broker).toContain('200 free ads every month');
    expect(broker).not.toMatch(/₹(499|1,499|2,998|3,999)|60[- ]Days?|Team Seat/i);

    // CSV & WhatsApp-Forward importers
    expect(broker).toContain('parseCsvDrafts');
    expect(broker).toContain('parseWhatsAppBatch');
    expect(broker).toContain('/v1/listings/batch-draft');

    // Bulk actions (strictly aligned with POST /v1/listings/bulk-action schema)
    expect(broker).toContain('/v1/listings/bulk-action');
    expect(broker).toContain('PRICE_ADJUST_PCT');
    expect(broker).toContain('percentDelta');

    // Lead CRM
    expect(broker).toContain('/v1/me/leads');
    expect(broker).toContain('normalizeLeadsPayload');

    // Market Intel
    expect(broker).toContain('/v1/intel/price-estimate');
    expect(broker).toContain('/v1/intel/price-trend');
    expect(broker).toContain('/v1/map/heatmap');

    // MCP hub
    expect(broker).toContain('/v1/me/mcp-status');
    expect(broker).toContain('200 MCP calls a day, up to 1,000 records a call');
  });
});
