import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  CompareMatrixView,
  buildFallbackCompareResponse,
} from '../src/app/compare/page';
import { DeveloperPortalView } from '../src/app/developers/page';
import ExploreMapPage, {
  computeViewportBounds,
  computeVisibleOsmTiles,
  projectGeoToViewport,
  projectPolygonToSvgPoints,
} from '../src/app/explore/page';
import { ListingDetailView } from '../src/app/listing/[id]/page';
import { MarketplaceHomeView } from '../src/app/page';
import {
  SellerProfileView,
  buildFallbackSellerBundle,
} from '../src/app/seller/[id]/page';
import {
  PARTNER_WEBHOOK_SIGNATURE_HEADER,
  PUBLIC_API_KEY_HEADER,
  computePartnerWebhookHmac,
  getComplianceReservationPolicySummary,
  getDeveloperPortalOpenApiCatalog,
  getMcpQuickstartConfig,
  getPartnerWebhookVerifierSnippet,
  getSandboxWalkthroughSteps,
  getSupportedPartnerWebhookEvents,
  verifyPartnerWebhookHmac,
} from '../src/lib/developerPortalModel';
import {
  SUPPORTED_WEB_LOCALES,
  buildCanonicalListingUrl,
  buildListingPageMetadata,
  buildLocaleSwitcherModel,
  buildMarketplaceHomeMetadata,
  buildNativeAppDeepLink,
  generateListingJsonLd,
  getLocalizedModeLabel,
  serializeJsonLdForScript,
} from '../src/lib/seoMetadata';
import {
  FALLBACK_PUBLIC_LISTINGS,
  FALLBACK_PUBLIC_MODES,
  MULTI_CITY_HUBS,
  WebApiHttpError,
  assertZeroPiiPublicListing,
  createWebApiClient,
  sanitizePublicListingForWeb,
} from '../src/lib/webApiClient';

describe('@sellox/web — 23-Language Indian Switcher (P4-APP-01)', () => {
  it('supports all 23 canonical Indian web locales with native scripts, dir, and reviewed flags', () => {
    expect(SUPPORTED_WEB_LOCALES).toEqual([
      'en',
      'ml',
      'hi',
      'bn',
      'te',
      'mr',
      'ta',
      'ur',
      'gu',
      'kn',
      'or',
      'pa',
      'as',
      'mai',
      'sat',
      'ks',
      'ne',
      'sd',
      'kok',
      'doi',
      'mni',
      'brx',
      'sa',
    ]);

    const taModel = buildLocaleSwitcherModel({
      locale: 'ta-IN,en;q=0.8',
      pathname: '/',
      query: { mode: 'motors', city: 'coimbatore' },
    });

    expect(taModel.activeLocale).toBe('en');
    expect(taModel.activeMetadata.bcp47).toBe('en-IN');
    expect(taModel.activeMetadata.dir).toBe('ltr');
    expect(taModel.activeMetadata.reviewed).toBe(true);
    expect(taModel.options).toHaveLength(23);
    expect(
      taModel.options
        .filter((o) => ['en', 'ml', 'ta', 'kn', 'hi'].includes(o.code))
        .map((o) => o.nativeName),
    ).toEqual(['English', 'മലയാളം', 'हिन्दी', 'தமிழ்', 'ಕನ್ನಡ']);

    const urduOption = taModel.options.find((o) => o.code === 'ur');
    expect(urduOption?.dir).toBe('rtl');
    expect(urduOption?.reviewed).toBe(false);
    const mlOption = taModel.options.find((o) => o.code === 'ml');
    expect(mlOption?.reviewed).toBe(true);

    const activeOption = taModel.options.find((o) => o.active);
    expect(taModel.activeLocale).toBe('en');
    expect(activeOption?.code).toBe('en');
    expect(activeOption?.href).toContain('mode=motors');
    expect(activeOption?.href).toContain('city=coimbatore');
    expect(activeOption?.href).toContain('lang=en');
    expect(taModel.options.find((o) => o.code === 'ta')?.available).toBe(false);
  });

  it('localizes all 11 marketplace modes across English, Malayalam, Tamil, Kannada, and Hindi', () => {
    expect(FALLBACK_PUBLIC_MODES).toHaveLength(11);

    for (const locale of SUPPORTED_WEB_LOCALES) {
      const labels = FALLBACK_PUBLIC_MODES.map((m) =>
        getLocalizedModeLabel(m.key, locale),
      );
      expect(labels.every((label) => label.trim().length > 0)).toBe(true);
    }

    expect(getLocalizedModeLabel('motors', 'ml')).toBe('വാഹനങ്ങൾ');
    expect(getLocalizedModeLabel('motors', 'ta')).toBe('வாகனங்கள்');
    expect(getLocalizedModeLabel('motors', 'kn')).toBe('ವಾഹನಗಳು'.replace('ഹ', 'ಹ'));
    expect(getLocalizedModeLabel('motors', 'hi')).toBe('वाहन');
  });
});

describe('@sellox/web — SEO JSON-LD, Canonical Deep Links & Zero-PII Privacy (P4-APP-01)', () => {
  const sampleListing = FALLBACK_PUBLIC_LISTINGS[0]!;

  it('generates canonical universal deep-link URLs matching https://onwaymarket.in/listing/:id', () => {
    const canonical = buildCanonicalListingUrl(sampleListing.id);
    expect(canonical).toBe(
      `https://onwaymarket.in/listing/${sampleListing.id}`,
    );
    expect(buildNativeAppDeepLink(sampleListing)).toBe(
      `sellox://listing/${sampleListing.id}`,
    );

    const homeMeta = buildMarketplaceHomeMetadata('kn');
    expect(homeMeta.alternates?.canonical).toBe('https://onwaymarket.in/');

    const listingMeta = buildListingPageMetadata(sampleListing, 'ml');
    expect(listingMeta.alternates?.canonical).toBe(canonical);
    expect(listingMeta.alternates?.languages).toMatchObject({
      'en-IN': `${canonical}?lang=en`,
      'ml-IN': `${canonical}?lang=ml`,
      'x-default': canonical,
    });
    expect(listingMeta.alternates?.languages).not.toHaveProperty('ta-IN');
    expect(listingMeta.alternates?.languages).not.toHaveProperty('hi-IN');
  });

  it('generates Schema.org Product & Offer JSON-LD with zero leaked PII or exact coordinates', () => {
    const jsonLd = generateListingJsonLd(sampleListing, 'en');
    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(jsonLd['@type']).toBe('Product');
    expect(jsonLd.url).toBe(`https://onwaymarket.in/listing/${sampleListing.id}`);
    expect(jsonLd.sku).toBe(sampleListing.publicCode);
    expect(jsonLd.offers['@type']).toBe('Offer');
    expect(jsonLd.offers.priceCurrency).toBe('INR');
    expect(jsonLd.offers.price).toBe(sampleListing.price.amountInr);
    expect(jsonLd.offers.url).toBe(
      `https://onwaymarket.in/listing/${sampleListing.id}`,
    );

    const serialized = serializeJsonLdForScript(jsonLd);
    expect(serialized).not.toContain('phone');
    expect(serialized).not.toContain('email');
    expect(serialized).not.toContain(String(sampleListing.publicPoint.lat));
    expect(serialized).not.toContain(String(sampleListing.publicPoint.lng));
    expect(serialized).not.toContain('</script>');
  });

  it('rejects leaked seller PII, private coordinates, or non-EXACT polygons and sanitizes untrusted payloads', () => {
    expect(() =>
      assertZeroPiiPublicListing({
        ...sampleListing,
        phoneE164: '+919876543210',
      }),
    ).toThrow(/forbidden PII/i);

    expect(() =>
      assertZeroPiiPublicListing({
        ...sampleListing,
        seller: {
          ...sampleListing.seller,
          email: 'leak@example.com',
        },
      }),
    ).toThrow(/forbidden seller PII/i);

    expect(() =>
      assertZeroPiiPublicListing({
        ...sampleListing,
        exactLocation: { lat: 8.5581, lng: 76.8816 },
      }),
    ).toThrow(/forbidden PII\/exact-location/i);

    const sanitized = sanitizePublicListingForWeb({
      ...sampleListing,
      phoneE164: '+919876543210',
      exactLocation: { lat: 8.5581, lng: 76.8816 },
      riskScore: 42,
      seller: {
        ...sampleListing.seller,
        email: 'private@example.com',
      },
    });
    expect('phoneE164' in sanitized).toBe(false);
    expect('exactLocation' in sanitized).toBe(false);
    expect('email' in sanitized.seller).toBe(false);
  });
});

describe('@sellox/web — Typed WebApiClient & Multi-City SSR Fallbacks (P4-APP-01)', () => {
  it('includes all 6 Kerala & South India city hubs and falls back gracefully when API is offline', async () => {
    expect(MULTI_CITY_HUBS.map((h) => h.key)).toEqual([
      'tvm',
      'kochi',
      'kozhikode',
      'thrissur',
      'coimbatore',
      'bengaluru',
    ]);

    const offlineClient = createWebApiClient({
      baseUrl: 'http://localhost:59999',
      fetchImpl: async () => {
        throw new Error('ECONNREFUSED');
      },
    });

    const discovery = await offlineClient.loadMarketplaceDiscovery({
      city: 'kozhikode',
      mode: 'gadgets',
      acceptLanguage: 'ml',
    });
    expect(discovery.source).toBe('ssr_fallback');
    expect(discovery.listings).toEqual([]);

    await expect(offlineClient.loadListingDetail('SX-TVM2026A')).rejects.toThrow('ECONNREFUSED');
  });

  it('calls /public/v1/listings over HTTP with X-SellOx-Api-Key and parses error envelopes', async () => {
    const capturedHeaders: Record<string, string> = {};
    const liveClient = createWebApiClient({
      baseUrl: 'https://api.onwaymarket.in',
      publicApiKey: 'sx_pub_test_unit_check_key_0001',
      fetchImpl: async (_input, init) => {
        const hdrs = (init?.headers ?? {}) as Record<string, string>;
        Object.assign(capturedHeaders, hdrs);
        return new Response(
          JSON.stringify({
            data: {
              items: [FALLBACK_PUBLIC_LISTINGS[0]],
              pagination: {
                cursor: null,
                nextCursor: null,
                hasMore: false,
                limit: 20,
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });

    const resp = await liveClient.listPublicListings(
      { mode: 'motors', limit: 20 },
      'ta-IN',
    );
    expect(resp.items).toHaveLength(1);
    expect(capturedHeaders[PUBLIC_API_KEY_HEADER]).toBe(
      'sx_pub_test_unit_check_key_0001',
    );
    expect(capturedHeaders['Accept-Language']).toBe('ta-IN');

    const errClient = createWebApiClient({
      baseUrl: 'https://api.onwaymarket.in',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            error: {
              code: 'RATE_LIMITED',
              message: 'SANDBOX quota exceeded',
              requestId: 'req-429',
            },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        ),
    });

    await expect(errClient.listPublicListings()).rejects.toBeInstanceOf(
      WebApiHttpError,
    );
  });
});

describe('@sellox/web — Developer Portal OpenAPI Catalog & Webhook HMAC Verifier (P4-DOCS-01)', () => {
  it('extracts all 6 /public/v1/* endpoints, SANDBOX/STARTER/PARTNER tiers, and MCP quickstart', () => {
    const catalog = getDeveloperPortalOpenApiCatalog();
    expect(catalog.openApiVersion).toBe('3.1.0');
    expect(catalog.tiers.map((t) => t.tier)).toEqual([
      'SANDBOX',
      'STARTER',
      'PARTNER',
    ]);
    expect(catalog.endpoints.map((e) => `${e.method} ${e.path}`)).toEqual(
      expect.arrayContaining([
        'GET /public/v1/listings',
        'GET /public/v1/listings/{id}',
        'GET /public/v1/modes',
        'GET /public/v1/localities',
        'POST /public/v1/partners/quotes',
        'POST /public/v1/partners/webhooks',
      ]),
    );

    const webhookOp = catalog.endpoints.find(
      (e) => e.path === '/public/v1/partners/webhooks',
    );
    expect(webhookOp?.authHeader).toBe(PARTNER_WEBHOOK_SIGNATURE_HEADER);

    const steps = getSandboxWalkthroughSteps();
    expect(steps).toHaveLength(3);
    expect(steps[0]?.title).toContain('sx_pub_test_');

    const mcp = getMcpQuickstartConfig();
    expect(mcp.streamableHttpEndpoint).toBe('https://mcp.onwaymarket.in/mcp');
    expect(mcp.claudeDesktopJson).toContain('@sellox/mcp-stdio');

    const policy = getComplianceReservationPolicySummary();
    expect(policy.envFlag).toBe('RESERVATIONS_COMPLIANCE_APPROVED');
    expect(policy.maxHoldInr).toBe(25_000);
    expect(policy.maxHoldPct).toBe(5);
  });

  it('computes and verifies HMAC-SHA256 partner webhook signatures and emits verifier snippet', () => {
    const rawPayload = JSON.stringify({
      eventId: 'evt_insp_2026_01',
      eventType: 'partner.inspection.report_ready',
      bookingStatus: 'COMPLETED',
    });
    const secret = 'test-partner-webhook-hmac-secret-32chars';

    const sig = computePartnerWebhookHmac(rawPayload, secret);
    expect(sig).toMatch(/^[0-9a-f]{64}$/);

    expect(
      verifyPartnerWebhookHmac({
        rawBodyUtf8: rawPayload,
        signatureHeader: sig,
        webhookSecret: secret,
      }),
    ).toBe(true);

    expect(
      verifyPartnerWebhookHmac({
        rawBodyUtf8: `${rawPayload} `,
        signatureHeader: sig,
        webhookSecret: secret,
      }),
    ).toBe(false);

    expect(
      verifyPartnerWebhookHmac({
        rawBodyUtf8: rawPayload,
        signatureHeader: 'malformed-signature',
        webhookSecret: secret,
      }),
    ).toBe(false);

    const snippet = getPartnerWebhookVerifierSnippet();
    expect(snippet).toContain("createHmac('sha256'");
    expect(snippet).toContain('timingSafeEqual');
    expect(getSupportedPartnerWebhookEvents()).toContain(
      'partner.inspection.report_ready',
    );
  });

  it('renders accessible SSR HTML for Marketplace Home, Listing Detail, and Developer Portal', () => {
    const homeHtml = renderToStaticMarkup(
      createElement(MarketplaceHomeView, {
        locale: 'hi',
        activeMode: 'all',
        activeCity: 'all',
        viewMode: 'map',
      }),
    );
    expect(homeHtml).toContain('lang="en-IN"');
    expect(homeHtml).toContain('dir="ltr"');
    expect(homeHtml).toContain('Marketplace 11-Mode Switcher');
    expect(homeHtml).toContain('Kerala and South India Locality Selector');
    expect(homeHtml).toContain('Bengaluru');
    expect(homeHtml).toContain('Coimbatore');

    const urduHomeHtml = renderToStaticMarkup(
      createElement(MarketplaceHomeView, {
        locale: 'ur',
        activeMode: 'all',
        activeCity: 'all',
        viewMode: 'grid',
      }),
    );
    expect(urduHomeHtml).toContain('lang="en-IN"');
    expect(urduHomeHtml).toContain('dir="ltr"');

    const detailHtml = renderToStaticMarkup(
      createElement(ListingDetailView, {
        listing: FALLBACK_PUBLIC_LISTINGS[0]!,
        locale: 'ml',
      }),
    );
    expect(detailHtml).toContain('application/ld+json');
    expect(detailHtml).toContain('Open in Sell-Ox App');
    expect(detailHtml).toContain('Inspected');
    expect(detailHtml).toContain(
      `https://onwaymarket.in/listing/${FALLBACK_PUBLIC_LISTINGS[0]!.id}`,
    );

    const portalHtml = renderToStaticMarkup(
      createElement(DeveloperPortalView, {
        selectedTag: 'Partner Integrations',
      }),
    );
    expect(portalHtml).toContain('openapi_public.json');
    expect(portalHtml).toContain('X-SellOx-Partner-Signature');
    expect(portalHtml).toContain('sx_pub_test_*');
  });
});

describe('@sellox/web — Anonymous Consumer /v1/* Fallback, Slippy Map, Compare & Seller Profile', () => {
  it('calls anonymous /v1/search + /v1/modes and /v1/listings/:id when publicApiKey is unset', async () => {
    const requestedPaths: string[] = [];
    const sample = FALLBACK_PUBLIC_LISTINGS[0]!;

    const consumerClient = createWebApiClient({
      baseUrl: 'http://127.0.0.1:4100',
      publicApiKey: '',
      fetchImpl: async (input) => {
        const url = new URL(String(input));
        requestedPaths.push(url.pathname);

        if (url.pathname === '/v1/modes') {
          return new Response(
            JSON.stringify({ data: FALLBACK_PUBLIC_MODES }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url.pathname === '/v1/search') {
          return new Response(
            JSON.stringify({
              data: [
                {
                  id: sample.id,
                  publicCode: sample.publicCode,
                  modeKey: sample.modeKey,
                  categoryKey: sample.categoryKey,
                  listingType: sample.listingType,
                  status: sample.status,
                  title: sample.title,
                  price: sample.price,
                  fairPriceVerdict: sample.fairPriceVerdict,
                  condition: sample.condition,
                  openToExchange: sample.openToExchange,
                  thumbnail: sample.thumbnail,
                  mediaCount: sample.mediaCount,
                  cardSpecs: sample.cardSpecs,
                  localityName: sample.localityName,
                  district: sample.district,
                  publicPoint: sample.publicPoint,
                  locationPrecision: sample.locationPrecision,
                  hasBoundary: false,
                  isPromoted: false,
                  seller: {
                    id: sample.seller.id,
                    displayName: sample.seller.displayName,
                    avatarUrl: null,
                    verifications: sample.seller.verifications,
                    ratingAvg: sample.seller.ratingAvg,
                  },
                  publishedAt: sample.publishedAt,
                  expiresAt: sample.expiresAt,
                },
              ],
              meta: {
                requestId: 'req-search-1',
                nextCursor: null,
                hasMore: false,
                totalApprox: 1,
                limit: 20,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url.pathname === `/v1/listings/${sample.id}`) {
          return new Response(
            JSON.stringify({
              data: {
                id: sample.id,
                publicCode: sample.publicCode,
                modeKey: sample.modeKey,
                categoryKey: sample.categoryKey,
                listingType: sample.listingType,
                status: sample.status,
                title: sample.title,
                description: sample.description ?? sample.title,
                schemaVersion: 1,
                attributes: sample.attributes,
                price: sample.price,
                fairPriceVerdict: sample.fairPriceVerdict,
                fairPriceBand: sample.fairPriceBand ?? null,
                condition: sample.condition,
                openToExchange: sample.openToExchange,
                thumbnail: sample.thumbnail,
                media: sample.media ?? [],
                mediaCount: sample.mediaCount,
                cardSpecs: sample.cardSpecs,
                localityName: sample.localityName,
                district: sample.district,
                publicPoint: sample.publicPoint,
                locationPrecision: sample.locationPrecision,
                hasBoundary: false,
                boundary: null,
                approxRadiusMeters: 420,
                priceChangeCount: 0,
                relistCount: 0,
                riskNotice: null,
                isPromoted: false,
                seller: {
                  id: sample.seller.id,
                  displayName: sample.seller.displayName,
                  avatarUrl: null,
                  verifications: sample.seller.verifications,
                  ratingAvg: sample.seller.ratingAvg,
                  ratingCount: sample.seller.ratingCount,
                  soldCount: 3,
                  activeListingCount: 1,
                  responseTimeMinutes: 12,
                  memberSince: sample.seller.memberSince,
                  lastActiveAt: sample.publishedAt,
                  isProSeller: sample.seller.isProSeller,
                },
                stats: { views: 25, saves: 4 },
                publishedAt: sample.publishedAt,
                expiresAt: sample.expiresAt,
                createdAt: sample.publishedAt!,
                updatedAt: sample.publishedAt!,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        return new Response(
          JSON.stringify({
            error: {
              code: 'NOT_FOUND',
              message: 'Not found',
              requestId: 'req-404',
            },
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });

    const discovery = await consumerClient.loadMarketplaceDiscovery({
      mode: 'motors',
      city: 'tvm',
      sort: 'newest',
    });
    expect(discovery.source).toBe('live_api');
    expect(discovery.listings).toHaveLength(1);
    expect(discovery.listings[0]?.id).toBe(sample.id);
    expect(requestedPaths).toContain('/v1/search');
    expect(requestedPaths).toContain('/v1/modes');

    const detail = await consumerClient.loadListingDetail(sample.id);
    expect(detail.source).toBe('live_api');
    expect(detail.listing?.publicCode).toBe(sample.publicCode);
    expect(requestedPaths).toContain(`/v1/listings/${sample.id}`);
  });

  it('computes Web Mercator OSM slippy tiles, viewport bounds, and SVG plot polygon coordinates', () => {
    const kochiCenter = { lat: 10.0159, lng: 76.3419 };
    const tiles = computeVisibleOsmTiles(kochiCenter, 13, 800, 500);
    expect(tiles.length).toBeGreaterThanOrEqual(6);
    expect(tiles[0]?.url).toMatch(
      /^https:\/\/tile\.openstreetmap\.org\/13\/\d+\/\d+\.png$/,
    );

    const bounds = computeViewportBounds(kochiCenter, 13, 800, 500);
    expect(bounds.minLat).toBeLessThan(kochiCenter.lat);
    expect(bounds.maxLat).toBeGreaterThan(kochiCenter.lat);
    expect(bounds.minLng).toBeLessThan(kochiCenter.lng);
    expect(bounds.maxLng).toBeGreaterThan(kochiCenter.lng);

    const centerProj = projectGeoToViewport(kochiCenter, kochiCenter, 13, 800, 500);
    expect(Math.round(centerProj.x)).toBe(400);
    expect(Math.round(centerProj.y)).toBe(250);

    const polyPoints = projectPolygonToSvgPoints(
      {
        type: 'Polygon',
        coordinates: [
          [
            [76.341, 10.015],
            [76.343, 10.015],
            [76.343, 10.017],
            [76.341, 10.015],
          ],
        ],
      },
      kochiCenter,
      14,
      800,
      500,
    );
    expect(polyPoints.split(' ')).toHaveLength(4);

    const exploreHtml = renderToStaticMarkup(createElement(ExploreMapPage));
    expect(exploreHtml).toContain('Interactive Hyperlocal Explore Map');
    expect(exploreHtml).toContain('OpenStreetMap contributors');
    expect(exploreHtml).toContain('SafeMeetSpots');
    expect(exploreHtml).toContain('Fair-Price Heatmap');
  });

  it('renders CompareMatrixView, SellerProfileView, and interactive ListingDetail actions with zero PII', () => {
    const cmpData = buildFallbackCompareResponse([
      FALLBACK_PUBLIC_LISTINGS[0]!.id,
      FALLBACK_PUBLIC_LISTINGS[1]!.id,
    ]);
    expect(cmpData).not.toBeNull();

    const cmpHtml = renderToStaticMarkup(
      createElement(CompareMatrixView, { data: cmpData! }),
    );
    expect(cmpHtml).toContain('Side-by-Side Comparison (2 Listings)');
    expect(cmpHtml).toContain(FALLBACK_PUBLIC_LISTINGS[0]!.title);
    expect(cmpHtml).toContain(FALLBACK_PUBLIC_LISTINGS[1]!.title);

    const sellerBundle = buildFallbackSellerBundle(
      FALLBACK_PUBLIC_LISTINGS[0]!.seller.id,
    );
    expect(sellerBundle).not.toBeNull();

    const sellerHtml = renderToStaticMarkup(
      createElement(SellerProfileView, {
        profile: sellerBundle!.profile,
        listings: sellerBundle!.listings,
        reviews: [
          {
            id: '55555555-5555-4555-8555-555555555501',
            conversationId: '66666666-6666-4666-8666-666666666601',
            listingId: FALLBACK_PUBLIC_LISTINGS[0]!.id,
            listingTitle: FALLBACK_PUBLIC_LISTINGS[0]!.title,
            reviewerId: '44444444-4444-4444-8444-444444444402',
            revieweeId: FALLBACK_PUBLIC_LISTINGS[0]!.seller.id,
            reviewer: {
              id: '44444444-4444-4444-8444-444444444402',
              displayName: 'Meera Menon',
              avatarUrl: null,
              verifications: ['PHONE', 'GOVT_ID'],
            },
            rating: 5,
            comment: 'Smooth handover at Technopark SafeMeetSpot!',
            tags: ['PUNCTUAL', 'ITEM_AS_DESCRIBED'],
            editCount: 0,
            createdAt: '2026-12-22T10:00:00.000Z',
          },
        ],
      }),
    );
    expect(sellerHtml).toContain('Arjun Nair');
    expect(sellerHtml).toContain('Phone Verified');
    expect(sellerHtml).toContain('Smooth handover at Technopark SafeMeetSpot!');
    expect(sellerHtml).not.toContain('+91');

    const detailHtml = renderToStaticMarkup(
      createElement(ListingDetailView, {
        listing: FALLBACK_PUBLIC_LISTINGS[0]!,
        locale: 'en',
      }),
    );
    expect(detailHtml).toContain('Save to Watchlist');
    expect(detailHtml).toContain('+ Compare');
    expect(detailHtml).toContain('Live Fair-Price IQR Market Gauge');
    expect(detailHtml).toContain('Partner Quote Estimator');
    expect(detailHtml).toContain('Public Questions &amp; Answers');
    expect(detailHtml).toContain(
      `/seller/${FALLBACK_PUBLIC_LISTINGS[0]!.seller.id}`,
    );
  });
});

