import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_EVENTS,
  AgentActionKind,
  AgentActionKindSchema,
  AgentActionStatus,
  AgentActionStatusSchema,
  AiJobStatusSchema,
  AiJobTypeSchema,
  AlertFrequencySchema,
  AnalyticsEnvelopeSchema,
  ApiErrorEnvelopeSchema,
  ApiTokenKind,
  ApiTokenKindSchema,
  AppealStatusSchema,
  AuthProviderSchema,
  BoostPlanSchema,
  BoostStatusSchema,
  CategorySchemaDtoSchema,
  type CategorySchemaDto,
  ConversationStatusSchema,
  CursorQuerySchema,
  DealStageSchema,
  DevicePlatformSchema,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  ErrorCode,
  ErrorCodeSchema,
  FairPriceBandSchema,
  GeoPointSchema,
  GeoPolygonSchema,
  IdempotencyStatusSchema,
  ItemConditionSchema,
  LanguageSchema,
  ListingStatus,
  ListingStatusSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  MVP_CATEGORY_KEYS,
  MVP_MODE_KEYS,
  McpScopeSchema,
  MediaKind,
  MediaKindSchema,
  MediaStatusSchema,
  MediaType,
  MessageKindSchema,
  MessageTypeSchema,
  MODE_KEYS,
  ModeKeySchema,
  ModerationActionTypeSchema,
  NotificationTypeSchema,
  OfferStatusSchema,
  PaymentStatusSchema,
  PriceDisplaySchema,
  PriceVerdictSchema,
  QUEUE_NAMES,
  QUEUE_NAME_VALUES,
  QUEUE_PAYLOAD_SCHEMAS,
  QuotaTierSchema,
  RT_CLIENT_EVENTS,
  RT_CLIENT_PAYLOAD_SCHEMAS,
  RT_NAMESPACE,
  RT_SERVER_EVENTS,
  RT_SERVER_PAYLOAD_SCHEMAS,
  ReportReasonSchema,
  ReportStatusSchema,
  ReportTargetTypeSchema,
  RiskLevelSchema,
  RiskSignalTypeSchema,
  SortOrderSchema,
  TokenKind,
  TravelModeSchema,
  UserRole,
  UserRoleSchema,
  UserStatusSchema,
  VerificationStatusSchema,
  VerificationType,
  VerificationTypeSchema,
  VisitStatusSchema,
  createSuccessEnvelopeSchema,
  evaluateVisibleWhen,
  getHttpStatusForErrorCode,
  parseQueueJobPayload,
  parseRtClientPayload,
  parseRtServerPayload,
  rtConversationRoom,
  rtUserRoom,
  validateListingAttributesAgainstSchema,
} from '../src/core.js';
import { z } from 'zod';

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';
const UUID_3 = '33333333-3333-4333-8333-333333333333';
const ISO_NOW = '2026-12-13T12:30:00.000Z';

describe('@sellox/contracts — Canonical Enums (00 §5 + DEC-001)', () => {
  it('exposes all canonical mode & MVP category keys', () => {
    expect(MVP_MODE_KEYS).toEqual([
      'all',
      'real_estate',
      'motors',
      'gadgets',
      'appliances',
      'furniture',
    ]);
    expect(MODE_KEYS).toHaveLength(11);
    expect(MVP_CATEGORY_KEYS).toHaveLength(36);
    expect(ModeKeySchema.parse('real_estate')).toBe('real_estate');
    expect(() => ModeKeySchema.parse('electronics')).toThrow();
  });

  it('includes DEC-001 ratified enum extensions (ListingStatus.PAUSED, DEALER_GST, RiskSignalType, McpScope)', () => {
    expect(UserRole.MODERATOR).toBe('MODERATOR');
    expect(UserRoleSchema.options).toEqual(['USER', 'MODERATOR', 'ADMIN']);
    expect(UserStatusSchema.options).toEqual([
      'ACTIVE',
      'SUSPENDED',
      'DELETED',
    ]);
    expect(AuthProviderSchema.options).toEqual(['PHONE', 'GOOGLE']);
    expect(VerificationType.DEALER_GST).toBe('DEALER_GST');
    expect(VerificationTypeSchema.options).toEqual([
      'PHONE',
      'EMAIL',
      'GOVT_ID',
      'DEALER_GST',
    ]);
    expect(VerificationStatusSchema.options).toEqual([
      'PENDING',
      'VERIFIED',
      'REJECTED',
    ]);
    expect(LanguageSchema.options).toEqual([
      'en', 'ml', 'hi', 'bn', 'te', 'mr', 'ta', 'ur', 'gu', 'kn', 'or', 'pa',
      'as', 'mai', 'sat', 'ks', 'ne', 'sd', 'kok', 'doi', 'mni', 'brx', 'sa',
    ]);

    expect(ListingTypeSchema.options).toEqual(['SALE', 'RENT', 'GIVEAWAY']);
    expect(ListingStatus.PAUSED).toBe('PAUSED');
    expect(ListingStatusSchema.options).toEqual([
      'DRAFT',
      'PENDING_REVIEW',
      'ACTIVE',
      'PAUSED',
      'RESERVED',
      'SOLD',
      'EXPIRED',
      'REMOVED',
      'REJECTED',
    ]);
    expect(ItemConditionSchema.options).toEqual([
      'NEW',
      'LIKE_NEW',
      'GOOD',
      'FAIR',
      'FOR_PARTS',
    ]);
    expect(LocationPrecisionSchema.options).toEqual(['EXACT', 'APPROXIMATE']);
    expect(MediaKindSchema.options).toEqual(['IMAGE', 'VIDEO']);
    expect(MediaType.IMAGE).toBe(MediaKind.IMAGE);
    expect(MediaStatusSchema.options).toEqual([
      'UPLOADING',
      'PROCESSING',
      'READY',
      'FAILED',
      'REJECTED',
    ]);
    expect(PriceVerdictSchema.options).toEqual([
      'GOOD',
      'FAIR',
      'HIGH',
      'UNKNOWN',
    ]);

    expect(ConversationStatusSchema.options).toEqual([
      'OPEN',
      'ARCHIVED',
      'BLOCKED',
    ]);
    expect(DealStageSchema.options).toEqual([
      'ENQUIRY',
      'NEGOTIATING',
      'AGREED',
      'VISIT_SCHEDULED',
      'COMPLETED',
      'CANCELLED',
    ]);
    expect(MessageKindSchema.options).toEqual([
      'TEXT',
      'IMAGE',
      'OFFER',
      'VISIT',
      'SYSTEM',
    ]);
    expect(MessageTypeSchema.options).toEqual(MessageKindSchema.options);
    expect(OfferStatusSchema.options).toEqual([
      'PENDING',
      'COUNTERED',
      'ACCEPTED',
      'DECLINED',
      'WITHDRAWN',
      'EXPIRED',
    ]);
    expect(VisitStatusSchema.options).toEqual([
      'PROPOSED',
      'CONFIRMED',
      'RESCHEDULED',
      'CANCELLED',
      'COMPLETED',
      'NO_SHOW',
    ]);

    expect(AlertFrequencySchema.options).toEqual([
      'INSTANT',
      'DAILY',
      'WEEKLY',
      'OFF',
    ]);
    expect(NotificationTypeSchema.options).toHaveLength(18);
    expect(ReportTargetTypeSchema.options).toEqual([
      'LISTING',
      'USER',
      'MESSAGE',
    ]);
    expect(ReportReasonSchema.options).toHaveLength(8);
    expect(ReportStatusSchema.options).toEqual([
      'OPEN',
      'IN_REVIEW',
      'ACTIONED',
      'DISMISSED',
    ]);
    expect(RiskSignalTypeSchema.options).toHaveLength(13);
    expect(RiskSignalTypeSchema.options).toEqual(
      expect.arrayContaining([
        'SUSPICIOUS_MCP_SCRAPING',
        'HIGH_REPORT_VELOCITY',
        'COORDINATED_ABUSE',
      ]),
    );
    expect(RiskLevelSchema.options).toEqual(['LOW', 'MEDIUM', 'HIGH']);
    expect(ModerationActionTypeSchema.options).toHaveLength(7);
    expect(AppealStatusSchema.options).toEqual([
      'SUBMITTED',
      'IN_REVIEW',
      'UPHELD',
      'OVERTURNED',
    ]);

    expect(ApiTokenKindSchema.options).toEqual(['PAT', 'OAUTH_ACCESS']);
    expect(TokenKind.PAT).toBe(ApiTokenKind.PAT);
    expect(McpScopeSchema.options).toEqual([
      'listings:read',
      'market:read',
      'account:read',
      'listings:write',
      'alerts:write',
      'offers:write',
      'chats:read',
      'chats:write',
    ]);
    expect(AgentActionKindSchema.options).toHaveLength(7);
    expect(AgentActionKind.PUBLISH_LISTING).toBe('PUBLISH_LISTING');
    expect(AgentActionStatusSchema.options).toHaveLength(7);
    expect(AgentActionStatus.EXECUTING).toBe('EXECUTING');
    expect(AiJobTypeSchema.options).toEqual([
      'LISTING_DRAFT',
      'NL_QUERY_PARSE',
      'IMAGE_EMBED',
      'TEXT_EMBED',
    ]);
    expect(AiJobStatusSchema.options).toEqual([
      'QUEUED',
      'RUNNING',
      'SUCCEEDED',
      'FAILED',
    ]);

    expect(BoostPlanSchema.options).toEqual([
      'BOOST_3D',
      'BOOST_7D',
      'TOP_7D',
      'REFERRAL_5D',
    ]);
    expect(BoostStatusSchema.options).toEqual([
      'PENDING_PAYMENT',
      'ACTIVE',
      'EXPIRED',
      'CANCELLED',
      'REFUNDED',
    ]);
    expect(PaymentStatusSchema.options).toEqual([
      'PENDING',
      'PAID',
      'FAILED',
      'REFUNDED',
      'EXPIRED',
    ]);
    expect(DevicePlatformSchema.options).toEqual(['ANDROID', 'IOS', 'WEB']);
    expect(QuotaTierSchema.options).toEqual(['FREE', 'PRO']);
    expect(IdempotencyStatusSchema.options).toEqual([
      'IN_PROGRESS',
      'COMPLETED',
      'FAILED',
    ]);
    expect(TravelModeSchema.options).toEqual(['walk', 'two_wheeler', 'car']);
    expect(SortOrderSchema.options).toEqual([
      'relevance',
      'nearest',
      'newest',
      'price_asc',
      'price_desc',
      'best_value',
      'most_saved',
    ]);
  });
});

describe('@sellox/contracts — Error Codes & Error Envelopes (00 §8)', () => {
  it('maps all 20 canonical ErrorCode values to exact HTTP status codes', () => {
    expect(ERROR_CODES).toHaveLength(20);
    expect(Object.keys(ERROR_HTTP_STATUS)).toHaveLength(20);

    expect(getHttpStatusForErrorCode(ErrorCode.VALIDATION_ERROR)).toBe(400);
    expect(getHttpStatusForErrorCode(ErrorCode.OTP_INVALID)).toBe(400);
    expect(getHttpStatusForErrorCode(ErrorCode.OTP_EXPIRED)).toBe(400);
    expect(getHttpStatusForErrorCode(ErrorCode.UNAUTHORIZED)).toBe(401);
    expect(getHttpStatusForErrorCode(ErrorCode.TOKEN_EXPIRED)).toBe(401);
    expect(getHttpStatusForErrorCode(ErrorCode.FORBIDDEN)).toBe(403);
    expect(getHttpStatusForErrorCode(ErrorCode.INSUFFICIENT_SCOPE)).toBe(403);
    expect(getHttpStatusForErrorCode(ErrorCode.NOT_FOUND)).toBe(404);
    expect(getHttpStatusForErrorCode(ErrorCode.CONFLICT)).toBe(409);
    expect(getHttpStatusForErrorCode(ErrorCode.LISTING_NOT_EDITABLE)).toBe(409);
    expect(getHttpStatusForErrorCode(ErrorCode.INVALID_STATE_TRANSITION)).toBe(
      409,
    );
    expect(getHttpStatusForErrorCode(ErrorCode.OFFER_NOT_ALLOWED)).toBe(409);
    expect(getHttpStatusForErrorCode(ErrorCode.APPROVAL_REQUIRED)).toBe(202);
    expect(getHttpStatusForErrorCode(ErrorCode.PAYLOAD_TOO_LARGE)).toBe(413);
    expect(getHttpStatusForErrorCode(ErrorCode.UNSUPPORTED_MEDIA_TYPE)).toBe(
      415,
    );
    expect(getHttpStatusForErrorCode(ErrorCode.RATE_LIMITED)).toBe(429);
    expect(getHttpStatusForErrorCode(ErrorCode.QUOTA_EXCEEDED)).toBe(429);
    expect(getHttpStatusForErrorCode(ErrorCode.OTP_TOO_MANY_ATTEMPTS)).toBe(
      429,
    );
    expect(getHttpStatusForErrorCode(ErrorCode.UPSTREAM_UNAVAILABLE)).toBe(503);
    expect(getHttpStatusForErrorCode(ErrorCode.INTERNAL_ERROR)).toBe(500);
  });

  it('validates ApiErrorEnvelopeSchema with localizedMessage and details', () => {
    const parsed = ApiErrorEnvelopeSchema.parse({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Price must be a positive whole number in INR',
        localizedMessage: 'വില പൂർണ്ണസംഖ്യയായി (INR) നൽകുക',
        details: [
          {
            field: 'priceInr',
            issue: 'too_small',
            message: 'Number must be greater than 0',
          },
        ],
        requestId: 'req_01JEXAMPLE001',
      },
    });
    expect(parsed.error.code).toBe('VALIDATION_ERROR');
    expect(() => ErrorCodeSchema.parse('BAD_REQUEST')).toThrow();
    expect(() =>
      ApiErrorEnvelopeSchema.parse({
        error: {
          code: 'NOT_FOUND',
          message: 'Missing',
          requestId: '',
        },
      }),
    ).toThrow();
  });
});

describe('@sellox/contracts — Envelopes, Geo & Money Primitives', () => {
  it('validates CursorQuerySchema and createSuccessEnvelopeSchema', () => {
    expect(CursorQuerySchema.parse({})).toEqual({ limit: 20 });
    expect(
      CursorQuerySchema.parse({ limit: '35', cursor: 'eyJpZCI6MX0' }),
    ).toEqual({
      limit: 35,
      cursor: 'eyJpZCI6MX0',
    });
    expect(() => CursorQuerySchema.parse({ limit: 0 })).toThrow();
    expect(() => CursorQuerySchema.parse({ limit: 51 })).toThrow();

    const ItemEnvelope = createSuccessEnvelopeSchema(
      z.object({ id: z.string().uuid(), publicCode: z.string() }),
    );
    const result = ItemEnvelope.parse({
      data: { id: UUID_1, publicCode: 'SX-7K3P9Q' },
      meta: {
        requestId: 'req_123',
        pagination: {
          cursor: null,
          nextCursor: 'eyJuZXh0IjoxfQ',
          hasMore: true,
          limit: 20,
          totalApprox: 142,
        },
      },
    });
    expect(result.meta?.pagination?.hasMore).toBe(true);
  });

  it('validates GeoPointSchema and GeoPolygonSchema WGS84 bounds and closed ring invariants', () => {
    // Technopark Phase 1 coordinates
    expect(GeoPointSchema.parse({ lat: 8.5581, lng: 76.8816 })).toEqual({
      lat: 8.5581,
      lng: 76.8816,
    });
    expect(() => GeoPointSchema.parse({ lat: 95, lng: 76.8816 })).toThrow();
    expect(() => GeoPointSchema.parse({ lat: 8.5581, lng: 185 })).toThrow();

    const validClosedSquare = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [76.88, 8.55],
          [76.89, 8.55],
          [76.89, 8.56],
          [76.88, 8.56],
          [76.88, 8.55],
        ],
      ],
    };
    expect(GeoPolygonSchema.parse(validClosedSquare)).toEqual(validClosedSquare);

    // Rejects unclosed ring
    expect(() =>
      GeoPolygonSchema.parse({
        type: 'Polygon',
        coordinates: [
          [
            [76.88, 8.55],
            [76.89, 8.55],
            [76.89, 8.56],
            [76.88, 8.56],
          ],
        ],
      }),
    ).toThrow(/closed/i);

    // Rejects ring with fewer than 4 points
    expect(() =>
      GeoPolygonSchema.parse({
        type: 'Polygon',
        coordinates: [
          [
            [76.88, 8.55],
            [76.89, 8.55],
            [76.88, 8.55],
          ],
        ],
      }),
    ).toThrow();

    // Rejects degenerate ring with < 3 distinct vertices
    expect(() =>
      GeoPolygonSchema.parse({
        type: 'Polygon',
        coordinates: [
          [
            [76.88, 8.55],
            [76.88, 8.55],
            [76.89, 8.55],
            [76.88, 8.55],
          ],
        ],
      }),
    ).toThrow(/distinct vertices/i);

    // Rejects out-of-bounds WGS84 coordinates in ring
    expect(() =>
      GeoPolygonSchema.parse({
        type: 'Polygon',
        coordinates: [
          [
            [181, 8.55],
            [76.89, 8.55],
            [76.89, 8.56],
            [181, 8.55],
          ],
        ],
      }),
    ).toThrow();
  });

  it('enforces integer whole INR in PriceDisplaySchema and FairPriceBandSchema', () => {
    expect(
      PriceDisplaySchema.parse({
        amountInr: 120000,
        formatted: '₹1,20,000',
        shortFormatted: '₹1.2 L',
        negotiable: true,
        listingType: 'SALE',
        pricePerUnit: {
          value: 450000,
          unit: 'cent',
          formatted: '₹4.5 L/cent',
        },
      }).amountInr,
    ).toBe(120000);

    // Reject float/paise
    expect(() =>
      PriceDisplaySchema.parse({
        amountInr: 120000.5,
        formatted: '₹1,20,000.50',
        shortFormatted: '₹1.2 L',
        negotiable: false,
        listingType: 'SALE',
      }),
    ).toThrow();

    expect(
      FairPriceBandSchema.parse({
        verdict: 'GOOD',
        bandMinInr: 45000,
        bandMaxInr: 55000,
        medianInr: 50000,
        deltaPct: -8.5,
        comparableCount: 14,
        radiusKm: 10,
        windowDays: 90,
        explanation: '8.5% below median in Kazhakkoottam',
      }).verdict,
    ).toBe('GOOD');

    expect(() =>
      FairPriceBandSchema.parse({
        verdict: 'FAIR',
        bandMinInr: 60000,
        bandMaxInr: 50000,
        medianInr: 55000,
        deltaPct: 0,
        comparableCount: 8,
        radiusKm: 10,
        windowDays: 90,
        explanation: 'Invalid band order',
      }),
    ).toThrow();
  });
});

describe('@sellox/contracts — Category Schema & Listing Attribute Validation', () => {
  const realEstateApartmentSchema: CategorySchemaDto =
    CategorySchemaDtoSchema.parse({
      categoryKey: 'real_estate.apartment',
      modeKey: 'real_estate',
      schemaVersion: 1,
      name: { en: 'Apartment / Flat', ml: 'അപ്പാർട്ട്മെന്റ് / ഫ്ലാറ്റ്' },
      allowedListingTypes: ['SALE', 'RENT', 'GIVEAWAY'],
      requiresCondition: false,
      supportsBoundary: true,
      fairPriceModelKey: 'real_estate_residential_sqft',
      fields: [
        {
          key: 'area_value',
          type: 'number',
          label: { en: 'Built-up / Plot Area', ml: 'വിസ്തീർണ്ണം' },
          unit: { key: 'sqft', en: 'sq.ft', ml: 'ച.അടി' },
          requiredForPublish: true,
          validation: { min: 100, max: 100000 },
          cardSlot: 2,
        },
        {
          key: 'bedrooms',
          type: 'integer',
          label: { en: 'Bedrooms (BHK)', ml: 'കിടപ്പുമുറികൾ' },
          requiredForPublish: true,
          validation: { min: 1, max: 12 },
          cardSlot: 1,
          facetConfig: {
            filterType: 'range',
            priority: 1,
            quickChip: true,
          },
        },
        {
          key: 'furnishing',
          type: 'enum',
          label: { en: 'Furnishing', ml: 'ഫർണിഷിംഗ്' },
          requiredForPublish: true,
          cardSlot: 3,
          options: [
            { value: 'unfurnished', label: { en: 'Unfurnished', ml: 'അൺഫർണിഷ്ഡ്' } },
            { value: 'semi', label: { en: 'Semi-Furnished', ml: 'സെമി-ഫർണിഷ്ഡ്' } },
            { value: 'full', label: { en: 'Fully Furnished', ml: 'ഫുൾ-ഫർണിഷ്ഡ്' } },
          ],
        },
        {
          key: 'amenities',
          type: 'multi_enum',
          label: { en: 'Amenities', ml: 'സൗകര്യങ്ങൾ' },
          requiredForPublish: false,
          validation: { minItems: 1, maxItems: 3 },
          options: [
            { value: 'lift', label: { en: 'Lift', ml: 'ലിഫ്റ്റ്' } },
            { value: 'gym', label: { en: 'Gym', ml: 'ജിം' } },
            { value: 'security', label: { en: '24x7 Security', ml: 'സെക്യൂരിറ്റി' } },
          ],
        },
        {
          key: 'road_access',
          type: 'boolean',
          label: { en: 'Tarred Road Access', ml: 'റോഡ് സൗകര്യം' },
          requiredForPublish: true,
        },
        {
          key: 'is_new_project',
          type: 'boolean',
          label: { en: 'New Developer Project', ml: 'പുതിയ പ്രോജക്റ്റ്' },
          requiredForPublish: false,
        },
        {
          key: 'rera_id',
          type: 'text',
          label: { en: 'K-RERA Registration ID', ml: 'കെ-റെറ നമ്പർ' },
          requiredForPublish: true,
          visibleWhen: {
            fieldKey: 'is_new_project',
            op: 'eq',
            value: true,
          },
          validation: {
            minLength: 5,
            maxLength: 40,
            pattern: '^K-RERA/',
          },
        },
        {
          key: 'deposit_inr',
          type: 'integer',
          label: { en: 'Security Deposit', ml: 'അഡ്വാൻസ് തുക' },
          requiredForPublish: true,
          applicableListingTypes: ['RENT'],
          validation: { min: 0, max: 50000000 },
        },
        {
          key: 'available_from',
          type: 'date',
          label: { en: 'Available From', ml: 'ലഭ്യമാകുന്ന തീയതി' },
          requiredForPublish: true,
          applicableListingTypes: ['RENT'],
        },
      ],
    });

  const scooterSchema: CategorySchemaDto = CategorySchemaDtoSchema.parse({
    categoryKey: 'motors.scooter',
    modeKey: 'motors',
    schemaVersion: 1,
    name: { en: 'Scooter', ml: 'സ്കൂട്ടർ' },
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    requiresCondition: true,
    fields: [
      {
        key: 'brand',
        type: 'text',
        label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
        requiredForPublish: true,
        validation: { minLength: 2, maxLength: 50 },
        cardSlot: 1,
      },
      {
        key: 'fuel',
        type: 'enum',
        label: { en: 'Fuel', ml: 'ഇന്ധനം' },
        requiredForPublish: true,
        cardSlot: 2,
        options: [
          { value: 'petrol', label: { en: 'Petrol', ml: 'പെട്രോൾ' } },
          { value: 'electric', label: { en: 'Electric', ml: 'ഇലക്ട്രിക്' } },
        ],
      },
      {
        key: 'engine_cc',
        type: 'integer',
        label: { en: 'Engine CC', ml: 'എഞ്ചിൻ സിസി' },
        requiredForPublish: true,
        visibleWhen: {
          fieldKey: 'fuel',
          op: 'not_in',
          value: ['electric'],
        },
        validation: { min: 49, max: 1000 },
        cardSlot: 3,
      },
    ],
  });

  it('rejects invalid CategorySchemaDto definitions (real_estate requiresCondition=true, cardSlot > 3)', () => {
    expect(() =>
      CategorySchemaDtoSchema.parse({
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        schemaVersion: 1,
        name: { en: 'Land', ml: 'സ്ഥലം' },
        allowedListingTypes: ['SALE'],
        requiresCondition: true,
        fields: [],
      }),
    ).toThrow(/requiresCondition=false/);

    expect(() =>
      CategorySchemaDtoSchema.parse({
        categoryKey: 'gadgets.mobile',
        modeKey: 'gadgets',
        schemaVersion: 1,
        name: { en: 'Mobile', ml: 'മൊബൈൽ' },
        allowedListingTypes: ['SALE'],
        requiresCondition: true,
        fields: [
          {
            key: 'brand',
            type: 'text',
            label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
            cardSlot: 4,
          },
        ],
      }),
    ).toThrow();
  });

  it('enforces real_estate => condition === null', () => {
    const validAttrs = {
      area_value: 1450,
      bedrooms: 3,
      furnishing: 'semi',
      road_access: true,
      is_new_project: false,
    };

    const okResult = validateListingAttributesAgainstSchema(
      validAttrs,
      realEstateApartmentSchema,
      'SALE',
      { condition: null, priceInr: 6500000 },
    );
    expect(okResult.valid).toBe(true);
    expect(okResult.errors).toEqual([]);

    const badConditionResult = validateListingAttributesAgainstSchema(
      validAttrs,
      realEstateApartmentSchema,
      'SALE',
      { condition: 'GOOD', priceInr: 6500000 },
    );
    expect(badConditionResult.valid).toBe(false);
    expect(badConditionResult.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'condition', issue: 'must_be_null' }),
      ]),
    );
  });

  it('enforces GIVEAWAY => priceInr === 0 and SALE|RENT => priceInr > 0', () => {
    const validScooterAttrs = {
      brand: 'Honda',
      fuel: 'petrol',
      engine_cc: 110,
    };

    const giveawayZero = validateListingAttributesAgainstSchema(
      validScooterAttrs,
      scooterSchema,
      'GIVEAWAY',
      { priceInr: 0, condition: 'FAIR' },
    );
    expect(giveawayZero.valid).toBe(true);

    const giveawayNonZero = validateListingAttributesAgainstSchema(
      validScooterAttrs,
      scooterSchema,
      'GIVEAWAY',
      { priceInr: 1000, condition: 'FAIR' },
    );
    expect(giveawayNonZero.valid).toBe(false);
    expect(giveawayNonZero.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'priceInr',
          issue: 'giveaway_must_be_zero',
        }),
      ]),
    );

    const saleZero = validateListingAttributesAgainstSchema(
      validScooterAttrs,
      scooterSchema,
      'SALE',
      { priceInr: 0, condition: 'GOOD' },
    );
    expect(saleZero.valid).toBe(false);
    expect(saleZero.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'priceInr',
          issue: 'must_be_positive',
        }),
      ]),
    );
  });

  it('evaluates visibleWhen (eq, neq, in, not_in) and applicableListingTypes accurately', () => {
    expect(
      evaluateVisibleWhen(
        { fieldKey: 'type', op: 'in', value: ['villa', 'house'] },
        { type: 'villa' },
      ),
    ).toBe(true);
    expect(
      evaluateVisibleWhen(
        { fieldKey: 'type', op: 'neq', value: 'land' },
        { type: 'land' },
      ),
    ).toBe(false);

    // Electric scooter hides engine_cc (`not_in: ['electric']`), so omitting engine_cc is valid
    const electricScooter = validateListingAttributesAgainstSchema(
      { brand: 'Ather', fuel: 'electric' },
      scooterSchema,
      'SALE',
      { priceInr: 95000, condition: 'LIKE_NEW' },
    );
    expect(electricScooter.valid).toBe(true);
    expect(electricScooter.sanitizedAttributes).toEqual({
      brand: 'Ather',
      fuel: 'electric',
    });

    // New developer project makes rera_id visible and required
    const missingRera = validateListingAttributesAgainstSchema(
      {
        area_value: 1200,
        bedrooms: 2,
        furnishing: 'unfurnished',
        road_access: true,
        is_new_project: true,
      },
      realEstateApartmentSchema,
      'SALE',
      { condition: null, priceInr: 5200000 },
    );
    expect(missingRera.valid).toBe(false);
    expect(missingRera.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'attributes.rera_id',
          issue: 'required',
        }),
      ]),
    );

    // RENT requires deposit_inr and available_from (applicableListingTypes: ['RENT'])
    const rentValid = validateListingAttributesAgainstSchema(
      {
        area_value: 1200,
        bedrooms: 2,
        furnishing: 'full',
        road_access: true,
        deposit_inr: 50000,
        available_from: '2026-12-20',
      },
      realEstateApartmentSchema,
      'RENT',
      { condition: null, priceInr: 18000 },
    );
    expect(rentValid.valid).toBe(true);
  });

  it('catches missing required fields, enum mismatches, multi_enum errors, bounds, and invalid dates', () => {
    const invalidResult = validateListingAttributesAgainstSchema(
      {
        area_value: 50, // < min 100
        furnishing: 'luxury_gold', // invalid enum
        amenities: ['lift', 'pool'], // 'pool' invalid multi_enum
        road_access: true,
        is_new_project: true,
        rera_id: 'BAD-123', // fails ^K-RERA/ pattern
        deposit_inr: 50000,
        available_from: '2026-02-30', // invalid calendar date
      },
      realEstateApartmentSchema,
      'RENT',
      { condition: null, priceInr: 20000 },
    );

    expect(invalidResult.valid).toBe(false);
    const errorMap = new Map(
      invalidResult.errors.map((e) => [e.field, e.issue]),
    );
    expect(errorMap.get('attributes.bedrooms')).toBe('required');
    expect(errorMap.get('attributes.area_value')).toBe('too_small');
    expect(errorMap.get('attributes.furnishing')).toBe('invalid_enum');
    expect(errorMap.get('attributes.amenities')).toBe('invalid_enum');
    expect(errorMap.get('attributes.rera_id')).toBe('invalid_format');
    expect(errorMap.get('attributes.available_from')).toBe('invalid_date');
  });
});

describe('@sellox/contracts — BullMQ Queue Contracts (00 §10 + DEC-001)', () => {
  it('defines all 17 canonical queue names and validates job payloads', () => {
    expect(QUEUE_NAME_VALUES).toHaveLength(17);
    expect(Object.keys(QUEUE_PAYLOAD_SCHEMAS)).toHaveLength(17);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.MEDIA_PROCESS, {
        mediaId: UUID_1,
        listingId: UUID_2,
        userId: UUID_3,
        purpose: 'LISTING',
        objectKey: `listings/${UUID_2}/${UUID_1}/orig`,
        type: 'IMAGE',
      }).purpose,
    ).toBe('LISTING');

    expect(
      parseQueueJobPayload(QUEUE_NAMES.MEDIA_GC, {
        scheduledAtIso: ISO_NOW,
      }).batchLimit,
    ).toBe(500);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.MEDIA_PURGE, {
        userId: UUID_3,
        objectKeys: [`listings/${UUID_2}/${UUID_1}/orig`],
        reason: 'ACCOUNT_DELETED',
      }).preserveAuditHashes,
    ).toBe(false);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.LISTING_EMBED, {
        listingId: UUID_2,
        triggeredBy: 'PUBLISH',
      }).triggeredBy,
    ).toBe('PUBLISH');

    expect(
      parseQueueJobPayload(QUEUE_NAMES.LISTING_PRICE_EVAL, {
        listingId: UUID_2,
        triggeredBy: 'PRICE_UPDATE',
      }).listingId,
    ).toBe(UUID_2);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.LISTING_RISK_SCAN, {
        listingId: UUID_2,
        trigger: 'MEDIA_READY',
        mediaId: UUID_1,
      }).trigger,
    ).toBe('MEDIA_READY');

    expect(
      parseQueueJobPayload(QUEUE_NAMES.LISTING_EXPIRE, {
        scheduledAtIso: ISO_NOW,
      }).reminderLeadDays,
    ).toBe(3);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.ALERTS_MATCH, {
        listingId: UUID_2,
        event: 'PRICE_DROP',
        oldPriceInr: 50000,
        newPriceInr: 45000,
      }).event,
    ).toBe('PRICE_DROP');

    // Rejects PRICE_DROP when newPriceInr >= oldPriceInr
    expect(() =>
      parseQueueJobPayload(QUEUE_NAMES.ALERTS_MATCH, {
        listingId: UUID_2,
        event: 'PRICE_DROP',
        oldPriceInr: 45000,
        newPriceInr: 50000,
      }),
    ).toThrow();

    expect(
      parseQueueJobPayload(QUEUE_NAMES.ALERTS_DIGEST, {
        frequency: 'DAILY',
        windowStartIso: '2026-12-12T02:30:00.000Z',
        windowEndIso: '2026-12-13T02:30:00.000Z',
      }).frequency,
    ).toBe('DAILY');

    expect(
      parseQueueJobPayload(QUEUE_NAMES.NOTIFICATIONS_PUSH, {
        notificationId: UUID_1,
        userId: UUID_3,
        type: 'NEW_MESSAGE',
        templateVars: { senderName: 'Arun', count: 1 },
        deepLink: `sellox://deals/${UUID_2}`,
      }).bypassQuietHours,
    ).toBe(false);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.AI_LISTING_DRAFT, {
        aiJobId: UUID_1,
        userId: UUID_3,
        mediaIds: [UUID_2],
        modeHint: 'gadgets',
        language: 'ml',
      }).language,
    ).toBe('ml');

    expect(
      parseQueueJobPayload(QUEUE_NAMES.INTEL_AGGREGATE, {
        targetDateIso: '2026-12-13',
      }).rebuildHeatmaps,
    ).toBe(true);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.AGENT_ACTIONS_EXPIRE, {
        scheduledAtIso: ISO_NOW,
      }).batchLimit,
    ).toBe(500);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.CHAT_RISK_SCAN, {
        messageId: UUID_1,
        conversationId: UUID_2,
        senderId: UUID_3,
      }).messageId,
    ).toBe(UUID_1);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.OFFER_EXPIRE, {
        offerId: UUID_1,
      }).offerId,
    ).toBe(UUID_1);
    expect(() => parseQueueJobPayload(QUEUE_NAMES.OFFER_EXPIRE, {})).toThrow();

    expect(
      parseQueueJobPayload(QUEUE_NAMES.MCP_AUDIT_ROLLUP, {
        utcDate: '2026-12-13',
      }).retentionDays,
    ).toBe(180);

    expect(
      parseQueueJobPayload(QUEUE_NAMES.DPDP_EXPORT, {
        exportJobId: UUID_1,
        userId: UUID_3,
        requestedAtIso: ISO_NOW,
      }).language,
    ).toBe('en');
  });
});

describe('@sellox/contracts — Socket.IO `/rt` Realtime Contracts (00 §9 + DEC-001)', () => {
  it('validates all 6 client->server and 11 server->client `/rt` event payloads', () => {
    expect(RT_NAMESPACE).toBe('/rt');
    expect(rtUserRoom(UUID_1)).toBe(`user:${UUID_1}`);
    expect(rtConversationRoom(UUID_2)).toBe(`conversation:${UUID_2}`);
    expect(Object.keys(RT_CLIENT_PAYLOAD_SCHEMAS)).toHaveLength(6);
    expect(Object.keys(RT_SERVER_PAYLOAD_SCHEMAS)).toHaveLength(11);

    expect(
      parseRtClientPayload(RT_CLIENT_EVENTS.CONVERSATION_JOIN, {
        conversationId: UUID_2,
      }).conversationId,
    ).toBe(UUID_2);
    expect(
      parseRtClientPayload(RT_CLIENT_EVENTS.CONVERSATION_LEAVE, {
        conversationId: UUID_2,
      }).conversationId,
    ).toBe(UUID_2);
    expect(
      parseRtClientPayload(RT_CLIENT_EVENTS.TYPING, {
        conversationId: UUID_2,
        isTyping: true,
      }).isTyping,
    ).toBe(true);
    expect(
      parseRtClientPayload(RT_CLIENT_EVENTS.READ_ACK, {
        conversationId: UUID_2,
        lastReadMessageId: UUID_1,
      }).lastReadMessageId,
    ).toBe(UUID_1);
    expect(parseRtClientPayload(RT_CLIENT_EVENTS.PRESENCE_PING, {})).toEqual(
      {},
    );
    expect(
      parseRtClientPayload(RT_CLIENT_EVENTS.AUTH_REFRESH, {
        token: 'eyJhbGciOiJIUzI1NiJ9.example',
      }).token,
    ).toContain('eyJ');

    expect(
      parseRtServerPayload(RT_SERVER_EVENTS.MESSAGE_NEW, {
        conversationId: UUID_2,
        message: {
          id: UUID_1,
          conversationId: UUID_2,
          senderId: UUID_3,
          type: 'TEXT',
          body: 'Available near Technopark?',
          riskWarnings: [],
          clientTempId: 'tmp_001',
          createdAt: ISO_NOW,
        },
      }).message.type,
    ).toBe('TEXT');

    expect(
      parseRtServerPayload(RT_SERVER_EVENTS.MESSAGE_ACK, {
        conversationId: UUID_2,
        clientTempId: 'tmp_001',
        messageId: UUID_1,
        createdAt: ISO_NOW,
      }).clientTempId,
    ).toBe('tmp_001');

    expect(
      parseRtServerPayload(RT_SERVER_EVENTS.MESSAGE_READ, {
        conversationId: UUID_2,
        userId: UUID_3,
        lastReadMessageId: UUID_1,
      }).userId,
    ).toBe(UUID_3);

    expect(
      parseRtServerPayload(RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, {
        listingId: UUID_1,
        status: 'PAUSED',
      }).status,
    ).toBe('PAUSED');
  });
});

describe('@sellox/contracts — Analytics Event Taxonomy & Zero-PII Envelope (01 §10)', () => {
  it('exposes all canonical snake_case analytics event names from 01 §10', () => {
    expect(ANALYTICS_EVENT_NAMES.length).toBeGreaterThanOrEqual(53);
    expect(ANALYTICS_EVENT_NAMES).toHaveLength(61);
    for (const eventName of ANALYTICS_EVENT_NAMES) {
      expect(eventName).toMatch(/^[a-z][a-z0-9_]*$/);
    }
    expect(ANALYTICS_EVENTS.ONBOARDING_STARTED).toBe('onboarding_started');
    expect(ANALYTICS_EVENTS.MCP_TOOL_CALLED).toBe('mcp_tool_called');
    expect(ANALYTICS_EVENTS.MODERATION_ACTION_TAKEN).toBe(
      'moderation_action_taken',
    );
  });

  it('accepts safe analytics payloads and strictly rejects PII fields or values', () => {
    const safeEnvelope = AnalyticsEnvelopeSchema.parse({
      event_name: ANALYTICS_EVENTS.LISTING_VIEWED,
      event_version: 1,
      timestamp_utc: ISO_NOW,
      session_id: UUID_1,
      actor_id: 'sha256_9f86d081884c7d659a2feaa0c55ad015',
      platform: 'android',
      app_version: '1.0.0+1',
      language: 'ml',
      active_mode: 'motors',
      district: 'Thiruvananthapuram',
      properties: {
        listing_id: UUID_2,
        category_key: 'motors.scooter',
        price_inr: 52000,
        price_verdict: 'GOOD',
        distance_m: 1400,
        source: 'explore',
        is_promoted: false,
      },
    });
    expect(safeEnvelope.event_name).toBe('listing_viewed');

    // Reject forbidden PII keys (phone, email, exact coordinates, otp, message_body)
    for (const forbiddenProp of [
      { phone: 'hidden' },
      { phoneE164: 'hidden' },
      { email: 'redacted' },
      { otp_code: '123456' },
      { location: { x: 1 } },
      { lat: 8.5581 },
      { lng: 76.8816 },
      { message_body: 'Hello seller' },
    ]) {
      expect(() =>
        AnalyticsEnvelopeSchema.parse({
          event_name: ANALYTICS_EVENTS.CHAT_MESSAGE_SENT,
          timestamp_utc: ISO_NOW,
          session_id: UUID_1,
          actor_id: 'anon_device_01',
          platform: 'ios',
          app_version: '1.0.0',
          language: 'en',
          active_mode: 'all',
          district: 'Thiruvananthapuram',
          properties: forbiddenProp,
        }),
      ).toThrow(/PII|Forbidden/i);
    }

    // Reject raw email address or raw phone number values even under benign keys
    expect(() =>
      AnalyticsEnvelopeSchema.parse({
        event_name: ANALYTICS_EVENTS.AUTH_LOGIN_SUCCEEDED,
        timestamp_utc: ISO_NOW,
        session_id: UUID_1,
        actor_id: 'buyer@example.com',
        platform: 'android',
        app_version: '1.0.0',
        language: 'en',
        active_mode: 'all',
        district: 'Thiruvananthapuram',
        properties: {},
      }),
    ).toThrow(/email/i);

    expect(() =>
      AnalyticsEnvelopeSchema.parse({
        event_name: ANALYTICS_EVENTS.AUTH_OTP_REQUESTED,
        timestamp_utc: ISO_NOW,
        session_id: UUID_1,
        actor_id: '+919876543210',
        platform: 'android',
        app_version: '1.0.0',
        language: 'en',
        active_mode: 'all',
        district: 'Thiruvananthapuram',
        properties: {},
      }),
    ).toThrow(/phone/i);
  });
});
