import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CreatePartnerBookingRequestSchema,
  CreatePublicApiKeyRequestSchema,
  CreateReservationHoldRequestSchema,
  CreatedPublicApiKeyResponseSchema,
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
  MAX_RESERVATION_HOLD_INR,
  MAX_RESERVATION_HOLD_PCT,
  PUBLIC_API_TIER_LIMITS,
  PartnerBookingDtoSchema,
  PartnerInspectionReportSummaryDtoSchema,
  PartnerQuoteDtoSchema,
  PartnerQuoteRequestSchema,
  PartnerTypeSchema,
  PartnerWebhookAckResponseSchema,
  PartnerWebhookEventDtoSchema,
  PublicApiKeyDtoSchema,
  PublicApiTierSchema,
  PublicListingDtoSchema,
  PublicListingRiskSignalDtoSchema,
  PublicListingSellerDtoSchema,
  PublicListingsQuerySchema,
  RefundReservationRequestSchema,
  ReleaseReservationRequestSchema,
  RESERVATION_COMPLIANCE_ENV_FLAG,
  ReservationHoldDtoSchema,
  ReservationHoldStatusSchema,
  buildPublicOpenApiDocument,
  computeMaxReservationHoldInr,
  getPublicOpenApiOutputPath,
  redactToPublicListingDto,
  serializePublicOpenApiDocument,
} from '../src/index.js';

const UUID_LISTING = 'b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d';
const UUID_CONV = 'c2d3e4f5-a6b7-48c9-8d0e-2f3a4b5c6d7e';
const UUID_BUYER = 'a1b2c3d4-0000-4000-8000-000000000001';
const UUID_SELLER = 'a1b2c3d4-0000-4000-8000-000000000002';
const UUID_KEY = 'd4e5f6a7-b8c9-49d0-9e1f-3a4b5c6d7e8f';
const UUID_QUOTE = 'e5f6a7b8-c9d0-4ae1-8f2a-4b5c6d7e8f90';
const UUID_BOOKING = 'f6a7b8c9-d0e1-4bf2-9a3b-5c6d7e8f9012';
const NOW = '2026-12-22T16:45:00.000Z';
const FUTURE = '2026-12-24T16:45:00.000Z';

const CLOSED_POLYGON = {
  type: 'Polygon' as const,
  coordinates: [
    [
      [76.88, 8.55],
      [76.89, 8.55],
      [76.89, 8.56],
      [76.88, 8.56],
      [76.88, 8.55],
    ] as [number, number][],
  ],
};

describe('@sellox/contracts — Phase 4 Public API, Partners, Reservations & Public OpenAPI (`P4-CNTR-01`)', () => {
  describe('1. Public Third-Party REST API Keys, Tiers & MCP-Parity Redacted Listings (`publicApi.ts`)', () => {
    it('validates PublicApiTierSchema, tier limits, prefix-only PublicApiKeyDto, and create-once plaintext response', () => {
      expect(PublicApiTierSchema.options).toEqual([
        'SANDBOX',
        'STARTER',
        'PARTNER',
      ]);
      expect(PUBLIC_API_TIER_LIMITS.SANDBOX.isSandbox).toBe(true);
      expect(PUBLIC_API_TIER_LIMITS.PARTNER.requestsPerDay).toBeGreaterThan(
        PUBLIC_API_TIER_LIMITS.STARTER.requestsPerDay,
      );

      const createReq = CreatePublicApiKeyRequestSchema.parse({
        name: 'Kerala Auto Portal Sandbox',
      });
      expect(createReq.tier).toBe('SANDBOX');
      expect(createReq.scopes).toEqual([
        'public:listings:read',
        'public:catalog:read',
      ]);
      expect(createReq.expiresInDays).toBe(90);

      // Duplicate scopes rejected
      expect(
        CreatePublicApiKeyRequestSchema.safeParse({
          name: 'Dup Scopes App',
          scopes: ['public:listings:read', 'public:listings:read'],
        }).success,
      ).toBe(false);

      const baseKeyDto = {
        id: UUID_KEY,
        name: 'Kerala Auto Portal Sandbox',
        tier: 'SANDBOX' as const,
        keyPrefix: 'sx_pub_test_9a8b7c6d',
        scopes: ['public:listings:read' as const],
        status: 'ACTIVE' as const,
        rateLimitRpm: 30,
        dailyQuota: 1_000,
        allowedOrigins: ['https://autoportal.example.in'],
        lastUsedAt: null,
        expiresAt: FUTURE,
        createdAt: NOW,
      };

      expect(PublicApiKeyDtoSchema.safeParse(baseKeyDto).success).toBe(true);

      // Tier/prefix mismatch rejected (STARTER/PARTNER require sx_pub_live_*)
      expect(
        PublicApiKeyDtoSchema.safeParse({
          ...baseKeyDto,
          tier: 'PARTNER',
          keyPrefix: 'sx_pub_test_9a8b7c6d',
        }).success,
      ).toBe(false);

      // PublicApiKeyDto strictly rejects plaintextKey and keyHash leaks
      expect(
        PublicApiKeyDtoSchema.safeParse({
          ...baseKeyDto,
          plaintextKey: 'sx_pub_test_9a8b7c6d_secret_0123456789abcdef',
        }).success,
      ).toBe(false);
      expect(
        PublicApiKeyDtoSchema.safeParse({
          ...baseKeyDto,
          keyHash: 'sha256_deadbeef',
        }).success,
      ).toBe(false);

      // CreatedPublicApiKeyResponse returns plaintextKey ONCE on create (and still blocks keyHash)
      const created = CreatedPublicApiKeyResponseSchema.safeParse({
        ...baseKeyDto,
        plaintextKey: 'sx_pub_test_9a8b7c6d_secret_0123456789abcdef',
      });
      expect(created.success).toBe(true);

      expect(
        CreatedPublicApiKeyResponseSchema.safeParse({
          ...baseKeyDto,
          plaintextKey: 'sx_pub_test_wrongprefix_secret_0123456789abcdef',
        }).success,
      ).toBe(false);
      expect(
        CreatedPublicApiKeyResponseSchema.safeParse({
          ...baseKeyDto,
          plaintextKey: 'sx_pub_test_9a8b7c6d_secret_0123456789abcdef',
          keyHash: 'sha256_deadbeef',
        }).success,
      ).toBe(false);
    });

    it('strictly redacts and rejects phoneE164, email, private location, non-EXACT boundary, and RiskSignal.details on PublicListingDto', () => {
      const validPublicListing = {
        id: UUID_LISTING,
        publicCode: 'SX-7K3P9Q',
        modeKey: 'real_estate' as const,
        categoryKey: 'real_estate.land',
        listingType: 'SALE' as const,
        status: 'ACTIVE' as const,
        title: '10 Cent Residential Plot near Technopark Phase 3',
        description: 'Tar road frontage, clear title.',
        attributes: { plot_area_cents: 10 },
        price: {
          amountInr: 8_500_000,
          formatted: '₹85,00,000',
          shortFormatted: '₹85L',
          negotiable: true,
          listingType: 'SALE' as const,
        },
        fairPriceVerdict: 'FAIR' as const,
        condition: null,
        openToExchange: false,
        thumbnail: null,
        mediaCount: 0,
        cardSpecs: [
          { key: 'plot_area_cents', label: 'Area', valueText: '10 cents' },
        ],
        localityName: 'Kazhakkoottam',
        district: 'Thiruvananthapuram',
        state: 'Kerala',
        publicPoint: { lat: 8.5581, lng: 76.8816 },
        locationPrecision: 'APPROXIMATE' as const,
        hasBoundary: true,
        boundary: null,
        approxRadiusMeters: 450,
        riskSignals: [
          {
            signalType: 'NEW_ACCOUNT' as const,
            riskLevel: 'LOW' as const,
          },
        ],
        seller: {
          id: UUID_SELLER,
          displayName: 'Rahul Menon',
          avatarUrl: null,
          verifications: ['PHONE' as const, 'GOVT_ID' as const],
          ratingAvg: 4.9,
          ratingCount: 14,
          memberSince: '2026-06-01T00:00:00.000Z',
          isProSeller: true,
        },
        publishedAt: NOW,
        expiresAt: FUTURE,
      };

      expect(PublicListingDtoSchema.safeParse(validPublicListing).success).toBe(
        true,
      );

      // EXACT precision allows closed polygon boundary
      expect(
        PublicListingDtoSchema.safeParse({
          ...validPublicListing,
          locationPrecision: 'EXACT',
          boundary: CLOSED_POLYGON,
        }).success,
      ).toBe(true);

      // Non-EXACT (APPROXIMATE) precision MUST reject non-null boundary!
      expect(
        PublicListingDtoSchema.safeParse({
          ...validPublicListing,
          locationPrecision: 'APPROXIMATE',
          boundary: CLOSED_POLYGON,
        }).success,
      ).toBe(false);

      // Rejects leaked PII / private location / riskScore on listing or seller
      for (const forbiddenField of [
        'phoneE164',
        'email',
        'location',
        'exactLocation',
        'riskScore',
      ]) {
        expect(
          PublicListingDtoSchema.safeParse({
            ...validPublicListing,
            [forbiddenField]: 'LEAKED',
          }).success,
          `PublicListingDto must reject ${forbiddenField}`,
        ).toBe(false);
      }

      expect(
        PublicListingSellerDtoSchema.safeParse({
          ...validPublicListing.seller,
          phoneE164: '+919876543210',
        }).success,
      ).toBe(false);
      expect(
        PublicListingSellerDtoSchema.safeParse({
          ...validPublicListing.seller,
          email: 'seller@example.com',
        }).success,
      ).toBe(false);

      // Rejects RiskSignal.details leak
      expect(
        PublicListingRiskSignalDtoSchema.safeParse({
          signalType: 'PRICE_ANOMALY',
          riskLevel: 'MEDIUM',
          details: { internalZScore: -4.2, rawModelPrompt: 'secret' },
        }).success,
      ).toBe(false);

      // redactToPublicListingDto strips PII, private location, APPROXIMATE boundary, and RiskSignal.details
      const redacted = redactToPublicListingDto({
        ...validPublicListing,
        phoneE164: '+919876543210',
        email: 'rahul@example.com',
        location: { lat: 8.5599, lng: 76.8833 },
        riskScore: 72,
        locationPrecision: 'APPROXIMATE',
        boundary: CLOSED_POLYGON,
        seller: {
          ...validPublicListing.seller,
          phoneE164: '+919876543210',
          email: 'rahul@example.com',
        },
        riskSignals: [
          {
            signalType: 'DUPLICATE_PHOTO',
            riskLevel: 'MEDIUM',
            details: { matchedListingId: UUID_CONV, hammingDistance: 3 },
          },
        ],
      });

      expect(redacted.boundary).toBeNull();
      expect(redacted.riskSignals).toEqual([
        { signalType: 'DUPLICATE_PHOTO', riskLevel: 'MEDIUM' },
      ]);
      for (const forbidden of FORBIDDEN_PUBLIC_API_LISTING_FIELDS) {
        expect(redacted).not.toHaveProperty(forbidden);
        expect(redacted.seller).not.toHaveProperty(forbidden);
      }

      // Query validation
      expect(
        PublicListingsQuerySchema.safeParse({
          mode: 'motors',
          lat: '8.5581',
          lng: '76.8816',
          minPriceInr: '50000',
          maxPriceInr: '200000',
        }).success,
      ).toBe(true);
      expect(
        PublicListingsQuerySchema.safeParse({
          lat: '8.5581', // missing lng
        }).success,
      ).toBe(false);
      expect(
        PublicListingsQuerySchema.safeParse({
          minPriceInr: 200000,
          maxPriceInr: 50000,
        }).success,
      ).toBe(false);
    });
  });

  describe('2. Movers & Vehicle/Property Inspection Partner Schemas (`partners.ts`)', () => {
    const sampleSla = {
      promisedResponseMinutes: 30,
      promisedCompletionHours: 24,
      slaDueAt: FUTURE,
      respondedAt: NOW,
      status: 'ON_TRACK' as const,
    };

    const sampleReport = {
      reportId: 'INSP-KL-2026-0042',
      verdict: 'PASS_WITH_ADVISORIES' as const,
      overallScorePct: 88,
      checkpointsTotal: 140,
      checkpointsPassed: 126,
      majorIssuesCount: 0,
      highlights: [
        'Engine compression & OBD-II scan clean',
        'Rear tyres at ~35% tread life',
      ],
      reportUrl: 'https://partners.onwaymarket.in/reports/INSP-KL-2026-0042.pdf',
      inspectedAt: NOW,
      badgeEligible: true,
    };

    it('validates PartnerTypeSchema, MOVERS pickup/dropoff rules, quote totals, bookings, and signed webhooks', () => {
      expect(PartnerTypeSchema.options).toEqual([
        'MOVERS',
        'VEHICLE_INSPECTION',
        'PROPERTY_LEGAL_CHECK',
      ]);

      // MOVERS requires pickupLocation and dropoffLocation
      expect(
        PartnerQuoteRequestSchema.safeParse({
          partnerType: 'MOVERS',
          listingId: UUID_LISTING,
          preferredDate: FUTURE,
        }).success,
      ).toBe(false);

      expect(
        PartnerQuoteRequestSchema.safeParse({
          partnerType: 'MOVERS',
          listingId: UUID_LISTING,
          pickupLocation: {
            localityName: 'Kazhakkoottam',
            district: 'Thiruvananthapuram',
            pincode: '695582',
            floorNumber: 3,
            hasServiceLift: true,
          },
          dropoffLocation: {
            localityName: 'Kakkanad',
            district: 'Ernakulam',
            pincode: '682030',
          },
          preferredDate: FUTURE,
        }).success,
      ).toBe(true);

      // VEHICLE_INSPECTION & PROPERTY_LEGAL_CHECK succeed without dropoffLocation
      expect(
        PartnerQuoteRequestSchema.safeParse({
          partnerType: 'VEHICLE_INSPECTION',
          listingId: UUID_LISTING,
          preferredDate: FUTURE,
        }).success,
      ).toBe(true);

      // PartnerQuoteDto checks baseAmountInr + taxAmountInr === totalAmountInr
      expect(
        PartnerQuoteDtoSchema.safeParse({
          quoteId: UUID_QUOTE,
          partnerId: 'certiauto_kl',
          partnerName: 'CertiAuto Kerala',
          partnerType: 'VEHICLE_INSPECTION',
          listingId: UUID_LISTING,
          baseAmountInr: 1_500,
          taxAmountInr: 270,
          totalAmountInr: 1_770,
          sla: sampleSla,
          validUntil: FUTURE,
          createdAt: NOW,
        }).success,
      ).toBe(true);

      expect(
        PartnerQuoteDtoSchema.safeParse({
          quoteId: UUID_QUOTE,
          partnerId: 'certiauto_kl',
          partnerName: 'CertiAuto Kerala',
          partnerType: 'VEHICLE_INSPECTION',
          listingId: UUID_LISTING,
          baseAmountInr: 1_500,
          taxAmountInr: 270,
          totalAmountInr: 2_000, // invalid sum
          sla: sampleSla,
          validUntil: FUTURE,
          createdAt: NOW,
        }).success,
      ).toBe(false);

      expect(
        CreatePartnerBookingRequestSchema.safeParse({
          quoteId: UUID_QUOTE,
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          scheduledAt: FUTURE,
          contactName: 'Anjali Nair',
          contactPhoneE164: '+919876543210',
        }).success,
      ).toBe(true);

      expect(
        PartnerBookingDtoSchema.safeParse({
          id: UUID_BOOKING,
          quoteId: UUID_QUOTE,
          partnerId: 'certiauto_kl',
          partnerName: 'CertiAuto Kerala',
          partnerType: 'VEHICLE_INSPECTION',
          listingId: UUID_LISTING,
          requestedByUserId: UUID_BUYER,
          status: 'COMPLETED',
          totalAmountInr: 1_770,
          scheduledAt: FUTURE,
          sla: { ...sampleSla, status: 'MET', completedAt: NOW },
          inspectionReport: sampleReport,
          createdAt: NOW,
          updatedAt: NOW,
        }).success,
      ).toBe(true);

      // Inspection report invariants
      expect(
        PartnerInspectionReportSummaryDtoSchema.safeParse({
          ...sampleReport,
          verdict: 'FAIL',
          badgeEligible: true, // FAIL cannot be badgeEligible
        }).success,
      ).toBe(false);
      expect(
        PartnerInspectionReportSummaryDtoSchema.safeParse({
          ...sampleReport,
          checkpointsPassed: 150, // > checkpointsTotal (140)
        }).success,
      ).toBe(false);

      // PartnerWebhookEventDto with SLA & inspection report summary
      expect(
        PartnerWebhookEventDtoSchema.safeParse({
          eventId: 'evt_insp_2026_991',
          eventType: 'partner.inspection.report_ready',
          partnerId: 'certiauto_kl',
          partnerType: 'VEHICLE_INSPECTION',
          bookingId: UUID_BOOKING,
          bookingStatus: 'COMPLETED',
          sla: { ...sampleSla, status: 'MET', completedAt: NOW },
          inspectionReport: sampleReport,
          occurredAt: NOW,
          signature: 'sha256=8f9e0d1c2b3a495867768594a3b2c1d0e1f2a3b4',
        }).success,
      ).toBe(true);

      // report_ready without inspectionReport rejected
      expect(
        PartnerWebhookEventDtoSchema.safeParse({
          eventId: 'evt_insp_2026_992',
          eventType: 'partner.inspection.report_ready',
          partnerId: 'certiauto_kl',
          partnerType: 'VEHICLE_INSPECTION',
          bookingId: UUID_BOOKING,
          bookingStatus: 'IN_PROGRESS',
          sla: sampleSla,
          inspectionReport: null,
          occurredAt: NOW,
          signature: 'sha256=8f9e0d1c2b3a495867768594a3b2c1d0e1f2a3b4',
        }).success,
      ).toBe(false);

      // SLA breach webhook requires BREACHED status + breachReason
      expect(
        PartnerWebhookEventDtoSchema.safeParse({
          eventId: 'evt_sla_breach_01',
          eventType: 'partner.sla.breached',
          partnerId: 'kerala_movers',
          partnerType: 'MOVERS',
          bookingId: UUID_BOOKING,
          bookingStatus: 'SLA_BREACHED',
          sla: {
            ...sampleSla,
            status: 'BREACHED',
            breachReason: 'Heavy monsoon traffic delay on NH-66',
          },
          occurredAt: NOW,
          signature: 'sha256=8f9e0d1c2b3a495867768594a3b2c1d0e1f2a3b4',
        }).success,
      ).toBe(true);

      expect(
        PartnerWebhookAckResponseSchema.safeParse({
          received: true,
          eventId: 'evt_insp_2026_991',
          processedAt: NOW,
        }).success,
      ).toBe(true);
    });
  });

  describe('3. Compliance-Gated Protected Reservation / Token Hold Schemas (`reservations.ts`)', () => {
    it('enforces <= 5% of listingPriceInr AND <= ₹25,000 INR token cap on CreateReservationHoldRequest and ReservationHoldDto', () => {
      expect(RESERVATION_COMPLIANCE_ENV_FLAG).toBe(
        'RESERVATIONS_COMPLIANCE_APPROVED',
      );
      expect(MAX_RESERVATION_HOLD_INR).toBe(25_000);
      expect(MAX_RESERVATION_HOLD_PCT).toBe(0.05);
      expect(ReservationHoldStatusSchema.options).toEqual([
        'PENDING_CAPTURE',
        'HELD',
        'RELEASED_TO_SELLER',
        'REFUNDED_TO_BUYER',
        'EXPIRED',
        'CANCELLED',
      ]);

      expect(computeMaxReservationHoldInr(100_000)).toBe(5_000);
      expect(computeMaxReservationHoldInr(1_000_000)).toBe(25_000);

      // ₹1,00,000 listing -> 5% cap is ₹5,000
      expect(
        CreateReservationHoldRequestSchema.safeParse({
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          listingPriceInr: 100_000,
          holdAmountInr: 5_000,
        }).success,
      ).toBe(true);

      // ₹5,001 exceeds 5% of ₹1,00,000 -> rejected!
      expect(
        CreateReservationHoldRequestSchema.safeParse({
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          listingPriceInr: 100_000,
          holdAmountInr: 5_001,
        }).success,
      ).toBe(false);

      // ₹10,00,000 listing -> 5% is ₹50,000, capped at ₹25,000
      expect(
        CreateReservationHoldRequestSchema.safeParse({
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          listingPriceInr: 1_000_000,
          holdAmountInr: 25_000,
        }).success,
      ).toBe(true);

      // ₹25,001 exceeds ₹25,000 absolute cap -> rejected!
      expect(
        CreateReservationHoldRequestSchema.safeParse({
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          listingPriceInr: 1_000_000,
          holdAmountInr: 25_001,
        }).success,
      ).toBe(false);

      // Fractional rupee rejected
      expect(
        CreateReservationHoldRequestSchema.safeParse({
          listingId: UUID_LISTING,
          conversationId: UUID_CONV,
          listingPriceInr: 100_000,
          holdAmountInr: 2_500.5,
        }).success,
      ).toBe(false);

      const baseHoldDto = {
        id: UUID_BOOKING,
        listingId: UUID_LISTING,
        conversationId: UUID_CONV,
        buyerId: UUID_BUYER,
        sellerId: UUID_SELLER,
        listingPriceInr: 400_000,
        holdAmountInr: 15_000, // <= 20,000 (5%) and <= 25,000
        status: 'HELD' as const,
        provider: 'RAZORPAY' as const,
        providerOrderId: 'order_rzp_hold_001',
        expiresAt: FUTURE,
        capturedAt: NOW,
        createdAt: NOW,
        updatedAt: NOW,
      };

      expect(ReservationHoldDtoSchema.safeParse(baseHoldDto).success).toBe(
        true,
      );

      // Self-hold (buyerId === sellerId) rejected
      expect(
        ReservationHoldDtoSchema.safeParse({
          ...baseHoldDto,
          sellerId: UUID_BUYER,
        }).success,
      ).toBe(false);

      // RELEASED_TO_SELLER requires releasedAt and forbids refundedAt
      expect(
        ReservationHoldDtoSchema.safeParse({
          ...baseHoldDto,
          status: 'RELEASED_TO_SELLER',
          releasedAt: NOW,
        }).success,
      ).toBe(true);
      expect(
        ReservationHoldDtoSchema.safeParse({
          ...baseHoldDto,
          status: 'RELEASED_TO_SELLER',
          releasedAt: null,
        }).success,
      ).toBe(false);

      // REFUNDED_TO_BUYER requires refundedAt
      expect(
        ReservationHoldDtoSchema.safeParse({
          ...baseHoldDto,
          status: 'REFUNDED_TO_BUYER',
          refundedAt: NOW,
          refundReason: 'INSPECTION_FAILED',
        }).success,
      ).toBe(true);
      expect(
        ReservationHoldDtoSchema.safeParse({
          ...baseHoldDto,
          status: 'REFUNDED_TO_BUYER',
          refundedAt: null,
        }).success,
      ).toBe(false);

      // Release & Refund request bodies
      expect(
        ReleaseReservationRequestSchema.safeParse({
          handoverConfirmationCode: '492817',
          notes: 'Buyer inspected vehicle and confirmed RC transfer docs',
        }).success,
      ).toBe(true);
      expect(
        ReleaseReservationRequestSchema.safeParse({
          handoverConfirmationCode: '12345', // must be 6 digits
        }).success,
      ).toBe(false);

      expect(
        RefundReservationRequestSchema.safeParse({
          reason: 'SELLER_NO_SHOW',
          notes: 'Seller did not arrive at SafeMeetSpot within 45 minutes',
        }).success,
      ).toBe(true);
    });
  });

  describe('4. Public Developer OpenAPI 3.1 Spec (`openapi_public.json`)', () => {
    it('emits deterministic OpenAPI 3.1.0 matching openapi_public.json on disk with all 6 /public/v1/* routes and zero PII leaks', () => {
      const firstRun = serializePublicOpenApiDocument();
      const secondRun = serializePublicOpenApiDocument();
      expect(secondRun).toBe(firstRun);

      const diskSpec = readFileSync(getPublicOpenApiOutputPath(), 'utf8');
      expect(diskSpec).toBe(firstRun);

      const doc = buildPublicOpenApiDocument();
      expect(doc.openapi).toBe('3.1.0');

      const paths = Object.keys(doc.paths ?? {});
      const requiredPaths = [
        '/public/v1/listings',
        '/public/v1/listings/{id}',
        '/public/v1/modes',
        '/public/v1/localities',
        '/public/v1/partners/quotes',
        '/public/v1/partners/webhooks',
      ];
      expect(paths.sort()).toEqual([...requiredPaths].sort());

      const schemas = (doc.components?.schemas ?? {}) as Record<
        string,
        { properties?: Record<string, unknown> }
      >;

      // Verify PublicListingDto & PublicListingSellerDto expose zero PII / private location keys
      const listingProps = Object.keys(
        schemas.PublicListingDto?.properties ?? {},
      );
      const sellerProps = Object.keys(
        schemas.PublicListingSellerDto?.properties ?? {},
      );
      const riskSignalProps = Object.keys(
        schemas.PublicListingRiskSignalDto?.properties ?? {},
      );
      const apiKeyProps = Object.keys(schemas.PublicApiKeyDto?.properties ?? {});

      expect(listingProps).toContain('publicPoint');
      for (const forbidden of FORBIDDEN_PUBLIC_API_LISTING_FIELDS) {
        expect(listingProps).not.toContain(forbidden);
        expect(sellerProps).not.toContain(forbidden);
      }
      expect(riskSignalProps).not.toContain('details');
      expect(apiKeyProps).toContain('keyPrefix');
      expect(apiKeyProps).not.toContain('plaintextKey');
      expect(apiKeyProps).not.toContain('keyHash');
    });
  });
});
