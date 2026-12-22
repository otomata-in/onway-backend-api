import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DeveloperPortalView } from '../src/app/developers/page';
import { ListingDetailView } from '../src/app/listing/[id]/page';
import { MarketplaceHomeView } from '../src/app/page';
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

describe('@sellox/web — 5-Language Regional Switcher (P4-APP-01)', () => {
  it('supports all 5 canonical regional web locales (en, ml, ta, kn, hi) with native scripts', () => {
    expect(SUPPORTED_WEB_LOCALES).toEqual(['en', 'ml', 'ta', 'kn', 'hi']);

    const taModel = buildLocaleSwitcherModel({
      locale: 'ta-IN,en;q=0.8',
      pathname: '/',
      query: { mode: 'motors', city: 'coimbatore' },
    });

    expect(taModel.activeLocale).toBe('ta');
    expect(taModel.activeMetadata.bcp47).toBe('ta-IN');
    expect(taModel.options).toHaveLength(5);
    expect(taModel.options.map((o) => o.nativeName)).toEqual([
      'English',
      'മലയാളം',
      'தமிழ்',
      'ಕನ್ನಡ',
      'हिन्दी',
    ]);

    const activeOption = taModel.options.find((o) => o.active);
    expect(activeOption?.code).toBe('ta');
    expect(activeOption?.href).toContain('mode=motors');
    expect(activeOption?.href).toContain('city=coimbatore');
    expect(activeOption?.href).toContain('lang=ta');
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

  it('generates canonical universal deep-link URLs matching https://sellox.app/listing/:id', () => {
    const canonical = buildCanonicalListingUrl(sampleListing.id);
    expect(canonical).toBe(
      `https://sellox.app/listing/${sampleListing.id}`,
    );
    expect(buildNativeAppDeepLink(sampleListing)).toBe(
      `sellox://listing/${sampleListing.id}`,
    );

    const homeMeta = buildMarketplaceHomeMetadata('kn');
    expect(homeMeta.alternates?.canonical).toBe('https://sellox.app/');

    const listingMeta = buildListingPageMetadata(sampleListing, 'ml');
    expect(listingMeta.alternates?.canonical).toBe(canonical);
    expect(listingMeta.alternates?.languages).toMatchObject({
      'en-IN': `${canonical}?lang=en`,
      'ml-IN': `${canonical}?lang=ml`,
      'ta-IN': `${canonical}?lang=ta`,
      'kn-IN': `${canonical}?lang=kn`,
      'hi-IN': `${canonical}?lang=hi`,
    });
  });

  it('generates Schema.org Product & Offer JSON-LD with zero leaked PII or exact coordinates', () => {
    const jsonLd = generateListingJsonLd(sampleListing, 'en');
    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(jsonLd['@type']).toBe('Product');
    expect(jsonLd.url).toBe(`https://sellox.app/listing/${sampleListing.id}`);
    expect(jsonLd.sku).toBe(sampleListing.publicCode);
    expect(jsonLd.offers['@type']).toBe('Offer');
    expect(jsonLd.offers.priceCurrency).toBe('INR');
    expect(jsonLd.offers.price).toBe(sampleListing.price.amountInr);
    expect(jsonLd.offers.url).toBe(
      `https://sellox.app/listing/${sampleListing.id}`,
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
    expect(discovery.listings).toHaveLength(1);
    expect(discovery.listings[0]?.district).toBe('Kozhikode');

    const detailByCode = await offlineClient.loadListingDetail('SX-TVM2026A');
    expect(detailByCode.source).toBe('ssr_fallback');
    expect(detailByCode.listing?.id).toBe(
      '22222222-2222-4222-8222-222222222201',
    );
  });

  it('calls /public/v1/listings over HTTP with X-SellOx-Api-Key and parses error envelopes', async () => {
    const capturedHeaders: Record<string, string> = {};
    const liveClient = createWebApiClient({
      baseUrl: 'https://api.sellox.app',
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
      baseUrl: 'https://api.sellox.app',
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
    expect(mcp.streamableHttpEndpoint).toBe('https://mcp.sellox.app/mcp');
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
    expect(homeHtml).toContain('lang="hi-IN"');
    expect(homeHtml).toContain('Marketplace 11-Mode Switcher');
    expect(homeHtml).toContain('Kerala and South India Locality Selector');
    expect(homeHtml).toContain('Bengaluru');
    expect(homeHtml).toContain('Coimbatore');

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
      `https://sellox.app/listing/${FALLBACK_PUBLIC_LISTINGS[0]!.id}`,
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

