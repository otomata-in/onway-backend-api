import { describe, expect, it } from 'vitest';
import {
  APPEAL_SUBMISSION_WINDOW_DAYS,
  AdminAppealsListQuerySchema,
  AdminAppealsListResponseSchema,
  BatchCreateListingDraftsRequestSchema,
  BatchCreateListingDraftsResponseSchema,
  CancelVisitRequestSchema,
  CompleteVisitRequestSchema,
  ConfirmVisitRequestSchema,
  CreateDealReviewRequestSchema,
  CreateModerationAppealRequestSchema,
  DealReviewDtoSchema,
  DecideModerationAppealRequestSchema,
  FORBIDDEN_RAW_GOVT_ID_KEYS,
  GovtIdVerificationInitRequestSchema,
  GovtIdVerificationStatusDtoSchema,
  MAX_BATCH_LISTING_DRAFTS,
  MIN_PET_AGE_WEEKS,
  McpClientApprovalRuleSchema,
  McpClientPolicyDtoSchema,
  ModerationAppealDtoSchema,
  PHASE3_CATEGORY_KEYS,
  PHASE3_CATEGORY_SCHEMAS,
  PHASE3_MODE_DEFINITIONS,
  PHASE3_MODE_KEYS,
  ProposeVisitRequestSchema,
  REVIEW_EDIT_WINDOW_HOURS,
  RescheduleVisitRequestSchema,
  SafeMeetSpotDtoSchema,
  SafeMeetSpotsQuerySchema,
  SafeMeetSpotsResponseSchema,
  SellerAnalyticsWindowSchema,
  SellerFunnelAnalyticsDtoSchema,
  SellerFunnelAnalyticsQuerySchema,
  UpdateDealReviewRequestSchema,
  UpsertMcpClientPolicyRequestSchema,
  UserReviewsListResponseSchema,
  VisitDtoSchema,
  validateListingAttributesAgainstSchema,
} from '../src/index.js';

const UUID_1 = '3f2b8c1e-5a4d-4b6e-9c7a-1d2e3f4a5b6c';
const UUID_2 = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const UUID_3 = '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
const UUID_4 = '7f6e5d4c-3b2a-4190-8a7b-6c5d4e3f2a1b';
const NOW = '2026-12-22T12:00:00.000Z';

describe('Phase 3 DTOs — Visits & SafeMeetSpots (`visits.ts`)', () => {
  it('validates ProposeVisitRequest, Confirm, Reschedule, Cancel, Complete, and SafeMeetSpots', () => {
    // Must supply either safeMeetSpotId or customLocation, not neither and not both
    expect(
      ProposeVisitRequestSchema.safeParse({ scheduledAt: NOW }).success,
    ).toBe(false);
    expect(
      ProposeVisitRequestSchema.safeParse({
        scheduledAt: NOW,
        safeMeetSpotId: UUID_1,
        customLocation: {
          label: 'Home Gate',
          point: { lat: 9.9312, lng: 76.2673 },
        },
      }).success,
    ).toBe(false);
    expect(
      ProposeVisitRequestSchema.safeParse({
        scheduledAt: NOW,
        safeMeetSpotId: UUID_1,
        notes: 'Meet near Phase 1 security desk',
      }).success,
    ).toBe(true);

    expect(
      ConfirmVisitRequestSchema.safeParse({
        revealExactLocation: true,
        expectedVersion: 1,
      }).success,
    ).toBe(true);

    expect(
      RescheduleVisitRequestSchema.safeParse({
        scheduledAt: '2026-12-23T15:00:00.000Z',
        safeMeetSpotId: UUID_2,
      }).success,
    ).toBe(true);
    expect(
      RescheduleVisitRequestSchema.safeParse({
        scheduledAt: '2026-12-23T15:00:00.000Z',
        safeMeetSpotId: UUID_2,
        customLocation: {
          label: 'Other Gate',
          point: { lat: 9.93, lng: 76.26 },
        },
      }).success,
    ).toBe(false);

    expect(
      CancelVisitRequestSchema.safeParse({ reason: 'Buyer delayed' }).success,
    ).toBe(true);
    expect(CompleteVisitRequestSchema.parse({})).toEqual({
      outcome: 'COMPLETED',
    });
    expect(
      CompleteVisitRequestSchema.safeParse({ outcome: 'NO_SHOW' }).success,
    ).toBe(true);

    const query = SafeMeetSpotsQuerySchema.parse({
      lat: '10.0159',
      lng: '76.3419',
    });
    expect(query.radiusKm).toBe(10);
    expect(query.limit).toBe(20);

    const spot = {
      id: UUID_1,
      localityId: UUID_2,
      name: 'Infopark Main Gate Police Aid Post',
      names: {
        en: 'Infopark Main Gate Police Aid Post',
        ml: 'ഇൻഫോപാർക്ക് മെയിൻ ഗേറ്റ് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
      },
      spotType: 'TECHPARK_GATE' as const,
      address: 'Kakkanad, Kochi, Ernakulam 682042',
      point: { lat: 10.0159, lng: 76.3419 },
      distanceMeters: 420,
      hasCctv: true,
      is24Hours: true,
      hoursNote: '24x7 security & CCTV coverage',
      enabled: true,
    };
    expect(SafeMeetSpotDtoSchema.safeParse(spot).success).toBe(true);
    expect(
      SafeMeetSpotsResponseSchema.safeParse({ items: [spot] }).success,
    ).toBe(true);
  });

  it('enforces exactLocationRevealed === true ONLY when visit status is CONFIRMED', () => {
    const baseVisit = {
      id: UUID_1,
      conversationId: UUID_2,
      proposedById: UUID_3,
      scheduledAt: '2026-12-23T10:30:00.000Z',
      safeMeetSpot: null,
      customLocation: {
        label: 'Kakkanad Apartment Gate',
        point: { lat: 10.0159, lng: 76.3419 },
      },
      notes: 'Call via masked bridge on arrival',
      createdAt: NOW,
      updatedAt: NOW,
    };

    // CONFIRMED allows exactLocationRevealed: true (+ revealedPoint)
    expect(
      VisitDtoSchema.safeParse({
        ...baseVisit,
        status: 'CONFIRMED',
        exactLocationRevealed: true,
        revealedPoint: { lat: 10.0161, lng: 76.3422 },
        confirmedAt: NOW,
      }).success,
    ).toBe(true);

    // Every non-CONFIRMED status MUST reject exactLocationRevealed: true
    for (const nonConfirmedStatus of [
      'PROPOSED',
      'RESCHEDULED',
      'CANCELLED',
      'COMPLETED',
      'NO_SHOW',
    ] as const) {
      expect(
        VisitDtoSchema.safeParse({
          ...baseVisit,
          status: nonConfirmedStatus,
          exactLocationRevealed: true,
        }).success,
        `status ${nonConfirmedStatus} must reject exactLocationRevealed=true`,
      ).toBe(false);

      // exactLocationRevealed: false is valid for all statuses (so long as revealedPoint is null/omitted)
      expect(
        VisitDtoSchema.safeParse({
          ...baseVisit,
          status: nonConfirmedStatus,
          exactLocationRevealed: false,
        }).success,
      ).toBe(true);
    }

    // revealedPoint cannot leak when exactLocationRevealed is false even if CONFIRMED
    expect(
      VisitDtoSchema.safeParse({
        ...baseVisit,
        status: 'CONFIRMED',
        exactLocationRevealed: false,
        revealedPoint: { lat: 10.0161, lng: 76.3422 },
      }).success,
    ).toBe(false);
  });
});

describe('Phase 3 DTOs — Post-Deal Verified Reviews (`reviews.ts`)', () => {
  it('enforces 1..5 integer star bounds, tag uniqueness, and 48h edit window', () => {
    expect(REVIEW_EDIT_WINDOW_HOURS).toBe(48);

    // Out-of-range or fractional star ratings rejected
    for (const invalidRating of [0, -1, 6, 3.5, Number.NaN]) {
      expect(
        CreateDealReviewRequestSchema.safeParse({
          rating: invalidRating,
          comment: 'Test',
        }).success,
      ).toBe(false);
    }

    // Valid 1..5 stars accepted
    for (const stars of [1, 2, 3, 4, 5]) {
      expect(
        CreateDealReviewRequestSchema.safeParse({
          rating: stars,
          comment: 'Punctual handover at Technopark gate.',
          tags: ['PUNCTUAL', 'ITEM_AS_DESCRIBED'],
        }).success,
      ).toBe(true);
    }

    // Duplicate tags rejected
    expect(
      CreateDealReviewRequestSchema.safeParse({
        rating: 5,
        tags: ['PUNCTUAL', 'PUNCTUAL'],
      }).success,
    ).toBe(false);

    // UpdateDealReviewRequest requires at least one mutated field
    expect(UpdateDealReviewRequestSchema.safeParse({}).success).toBe(false);
    expect(
      UpdateDealReviewRequestSchema.safeParse({
        rating: 4,
        comment: 'Updated within 48h window',
      }).success,
    ).toBe(true);

    // DealReviewDto rejects self-review and edits past 48h
    const validReview = {
      id: UUID_1,
      conversationId: UUID_2,
      reviewerId: UUID_3,
      revieweeId: UUID_4,
      rating: 5,
      comment: 'Smooth deal!',
      tags: ['FAIR_PRICE' as const],
      editCount: 1,
      editedAt: '2026-12-24T11:59:59.000Z', // 47h59m59s after NOW
      createdAt: NOW,
    };
    expect(DealReviewDtoSchema.safeParse(validReview).success).toBe(true);

    expect(
      DealReviewDtoSchema.safeParse({
        ...validReview,
        revieweeId: UUID_3, // self-review
      }).success,
    ).toBe(false);

    expect(
      DealReviewDtoSchema.safeParse({
        ...validReview,
        editedAt: '2026-12-24T12:00:01.000Z', // > 48h after NOW
      }).success,
    ).toBe(false);

    expect(
      UserReviewsListResponseSchema.safeParse({
        items: [validReview],
        ratingAvg: 4.9,
        ratingCount: 14,
        pagination: {
          cursor: null,
          nextCursor: null,
          hasMore: false,
          limit: 20,
        },
      }).success,
    ).toBe(true);
  });
});

describe('Phase 3 DTOs — Moderation Appeals & 4-Eyes Adjudication (`appeals.ts`)', () => {
  it('enforces 7-day appeal window, 4-eyes reviewer rule, and APPROVE_OVERTURN | REJECT_UPHOLD decisions', () => {
    expect(APPEAL_SUBMISSION_WINDOW_DAYS).toBe(7);

    expect(
      CreateModerationAppealRequestSchema.safeParse({
        moderationActionId: UUID_1,
        reasonText: 'short',
      }).success,
    ).toBe(false);

    expect(
      CreateModerationAppealRequestSchema.safeParse({
        moderationActionId: UUID_1,
        reasonText:
          'This invoice photo shows original purchase receipt from authorised Apple reseller.',
        evidenceMediaIds: [UUID_2],
      }).success,
    ).toBe(true);

    expect(
      DecideModerationAppealRequestSchema.safeParse({
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'VERIFIED_INVOICE_PROVIDED',
        decisionNote: 'Receipt matches serial number; restoring listing.',
      }).success,
    ).toBe(true);
    expect(
      DecideModerationAppealRequestSchema.safeParse({
        decision: 'REJECT_UPHOLD',
        reasonCode: 'COUNTERFEIT_CONFIRMED',
      }).success,
    ).toBe(true);
    expect(
      DecideModerationAppealRequestSchema.safeParse({
        decision: 'INVALID_DECISION',
        reasonCode: 'TEST',
      }).success,
    ).toBe(false);

    const baseAppeal = {
      id: UUID_1,
      moderationActionId: UUID_2,
      originalModeratorId: UUID_3,
      appellantId: UUID_4,
      reviewerId: '8b9c0d1e-2f3a-4b5c-9d6e-7f8a9b0c1d2e',
      status: 'OVERTURNED' as const,
      reasonCode: 'FALSE_POSITIVE_PHASH',
      reasonText: 'Photos were taken by me in my living room; receipt attached.',
      evidenceMediaIds: [],
      decisionNote: 'Overturned after second-moderator inspection.',
      actionCreatedAt: '2026-12-20T12:00:00.000Z',
      decidedAt: '2026-12-22T14:00:00.000Z',
      createdAt: NOW, // 2 days after actionCreatedAt (<= 7d)
      updatedAt: '2026-12-22T14:00:00.000Z',
    };
    expect(ModerationAppealDtoSchema.safeParse(baseAppeal).success).toBe(true);

    // 4-eyes violation: reviewerId === originalModeratorId
    expect(
      ModerationAppealDtoSchema.safeParse({
        ...baseAppeal,
        reviewerId: UUID_3,
      }).success,
    ).toBe(false);

    // Submitted > 7 days after moderation action
    expect(
      ModerationAppealDtoSchema.safeParse({
        ...baseAppeal,
        actionCreatedAt: '2026-12-10T12:00:00.000Z', // 12 days earlier
      }).success,
    ).toBe(false);

    expect(
      AdminAppealsListQuerySchema.safeParse({
        status: 'SUBMITTED',
        excludeModeratorId: UUID_3,
      }).success,
    ).toBe(true);

    expect(
      AdminAppealsListResponseSchema.safeParse({
        items: [baseAppeal],
        pagination: {
          cursor: null,
          nextCursor: null,
          hasMore: false,
          limit: 20,
        },
      }).success,
    ).toBe(true);
  });
});

describe('Phase 3 DTOs — P3 Modes, Pets < 8 Weeks Guard, Batch Drafts, MCP Client Policies, Funnel & GOVT_ID (`p3Modes.ts`)', () => {
  it('defines all 5 canonical Phase 3 modes and 31 category schemas, rejecting < 8 weeks pet age', () => {
    expect(PHASE3_MODE_DEFINITIONS.map((m) => m.key)).toEqual([
      ...PHASE3_MODE_KEYS,
    ]);
    expect(PHASE3_CATEGORY_KEYS.length).toBe(31);

    for (const key of PHASE3_CATEGORY_KEYS) {
      expect(PHASE3_CATEGORY_SCHEMAS[key]).toBeDefined();
    }

    // Verify `pets.dogs` schema field metadata enforces age_weeks >= 8 and non_wildlife_declaration
    const dogSchema = PHASE3_CATEGORY_SCHEMAS['pets.dogs'];
    const ageWeeksField = dogSchema.fields.find((f) => f.key === 'age_weeks');
    const wildlifeField = dogSchema.fields.find(
      (f) => f.key === 'non_wildlife_declaration',
    );
    expect(ageWeeksField).toBeDefined();
    expect(ageWeeksField?.requiredForPublish).toBe(true);
    expect(ageWeeksField?.validation?.min).toBe(MIN_PET_AGE_WEEKS);
    expect(MIN_PET_AGE_WEEKS).toBe(8);
    expect(wildlifeField).toBeDefined();
    expect(wildlifeField?.type).toBe('boolean');
    expect(wildlifeField?.requiredForPublish).toBe(true);

    // < 8 weeks puppy rejected by runtime schema validator
    const underAgeResult = validateListingAttributesAgainstSchema(
      {
        species: 'dog',
        breed: 'Indie',
        age_weeks: 6,
        vaccinated: true,
        is_adoption: true,
        non_wildlife_declaration: true,
      },
      dogSchema,
      'GIVEAWAY',
      { priceInr: 0, condition: null },
    );
    expect(underAgeResult.valid).toBe(false);
    expect(
      underAgeResult.errors.some((e) => e.field === 'attributes.age_weeks'),
    ).toBe(true);

    // >= 8 weeks puppy with non_wildlife_declaration passes
    const validPetResult = validateListingAttributesAgainstSchema(
      {
        species: 'dog',
        breed: 'Indie',
        age_weeks: 10,
        vaccinated: true,
        is_adoption: true,
        non_wildlife_declaration: true,
      },
      dogSchema,
      'GIVEAWAY',
      { priceInr: 0, condition: null },
    );
    expect(validPetResult.valid).toBe(true);

    // `free.*` schema allows only GIVEAWAY (`priceInr === 0`)
    const freeSchema = PHASE3_CATEGORY_SCHEMAS['free.household'];
    expect(freeSchema.allowedListingTypes).toEqual(['GIVEAWAY']);
    expect(
      validateListingAttributesAgainstSchema(
        {
          item_category_tag: 'Study Lamp',
          pickup_size: 'small',
          pickup_by: '2026-12-30',
        },
        freeSchema,
        'SALE',
        { priceInr: 100, condition: 'GOOD' },
      ).valid,
    ).toBe(false);
  });

  it('caps BatchCreateListingDraftsRequest strictly at 1..50 items', () => {
    expect(MAX_BATCH_LISTING_DRAFTS).toBe(50);
    const sampleItem = {
      clientRefId: 'row-1',
      categoryKey: 'commercial.office_pos',
      listingType: 'SALE' as const,
      title: 'Thermal Receipt Printer Epson TM-T82',
      priceInr: 6500,
      condition: 'GOOD' as const,
      location: { lat: 9.9312, lng: 76.2673 },
    };

    // 0 items rejected
    expect(
      BatchCreateListingDraftsRequestSchema.safeParse({ items: [] }).success,
    ).toBe(false);

    // 50 items accepted
    expect(
      BatchCreateListingDraftsRequestSchema.safeParse({
        items: Array.from({ length: 50 }, (_, idx) => ({
          ...sampleItem,
          clientRefId: `row-${idx + 1}`,
        })),
        source: 'MCP_BATCH',
      }).success,
    ).toBe(true);

    // 51 items rejected
    expect(
      BatchCreateListingDraftsRequestSchema.safeParse({
        items: Array.from({ length: 51 }, () => sampleItem),
      }).success,
    ).toBe(false);

    expect(
      BatchCreateListingDraftsResponseSchema.safeParse({
        createdCount: 1,
        failedCount: 0,
        created: [
          {
            index: 0,
            clientRefId: 'row-1',
            listingId: UUID_1,
            publicCode: 'SX-9K4M2P',
            categoryKey: 'commercial.office_pos',
            status: 'DRAFT',
          },
        ],
        errors: [],
      }).success,
    ).toBe(true);
  });

  it('validates per-client MCP approval policies including NEVER_ALLOW, ALWAYS_ASK, and ALLOW_LOW_RISK', () => {
    expect(McpClientApprovalRuleSchema.options).toEqual([
      'ALWAYS_ASK',
      'ALLOW_LOW_RISK',
      'NEVER_ALLOW',
    ]);

    expect(
      UpsertMcpClientPolicyRequestSchema.safeParse({
        defaultRule: 'NEVER_ALLOW',
      }).success,
    ).toBe(true);

    expect(
      McpClientPolicyDtoSchema.safeParse({
        clientId: 'sx_client_claude_desktop',
        clientName: 'Claude Desktop',
        defaultRule: 'ALLOW_LOW_RISK',
        kindOverrides: {
          SEND_MESSAGE: 'NEVER_ALLOW',
          SEND_OFFER: 'ALWAYS_ASK',
          PUBLISH_LISTING: 'ALWAYS_ASK',
        },
        grantedScopes: ['listings:read', 'chats:write', 'offers:write'],
        updatedAt: NOW,
      }).success,
    ).toBe(true);

    expect(
      UpsertMcpClientPolicyRequestSchema.safeParse({
        defaultRule: 'AUTO_APPROVE_ALL',
      }).success,
    ).toBe(false);
  });

  it('validates SellerFunnelAnalyticsDto (7d/30d/90d) and strictly blocks raw Aadhaar/PAN in GovtIdVerification DTOs', () => {
    expect(SellerAnalyticsWindowSchema.options).toEqual(['7d', '30d', '90d']);
    expect(SellerFunnelAnalyticsQuerySchema.parse({})).toEqual({
      window: '30d',
    });

    expect(
      SellerFunnelAnalyticsDtoSchema.safeParse({
        window: '30d',
        mode: 'motors',
        views: 2400,
        saves: 180,
        chats: 64,
        offers: 22,
        deals: 7,
        conversionRates: {
          viewToSavePct: 7.5,
          viewToChatPct: 2.67,
          chatToOfferPct: 34.38,
          offerToDealPct: 31.82,
        },
        dailySeries: [
          {
            date: '2026-12-21',
            views: 90,
            saves: 8,
            chats: 3,
            offers: 1,
            deals: 1,
          },
        ],
        activeListingsUsed: 18,
        activeListingsLimit: 200,
        generatedAt: NOW,
      }).success,
    ).toBe(true);

    // Valid tokenized GOVT_ID init & status (strictly providerRef + maskedTarget)
    expect(
      GovtIdVerificationInitRequestSchema.safeParse({
        documentType: 'DIGILOCKER',
        redirectReturnUrl: 'https://onwaymarket.in/me/verification/callback',
      }).success,
    ).toBe(true);

    expect(
      GovtIdVerificationStatusDtoSchema.safeParse({
        verificationId: UUID_1,
        type: 'GOVT_ID',
        documentType: 'DIGILOCKER',
        status: 'VERIFIED',
        providerRef: 'digilocker_ref_9f8e7d6c5b4a',
        maskedTarget: 'XXXX-XXXX-4210',
        verifiedAt: NOW,
      }).success,
    ).toBe(true);

    // Zero raw Aadhaar/PAN fields exist on schema shapes
    const initKeys = Object.keys(GovtIdVerificationInitRequestSchema.shape);
    const statusKeys = Object.keys(GovtIdVerificationStatusDtoSchema.shape);
    for (const forbidden of FORBIDDEN_RAW_GOVT_ID_KEYS) {
      expect(initKeys).not.toContain(forbidden);
      expect(statusKeys).not.toContain(forbidden);

      // Extra raw Aadhaar/PAN fields are actively rejected by .strict()
      expect(
        GovtIdVerificationInitRequestSchema.safeParse({
          documentType: 'DIGILOCKER',
          redirectReturnUrl: 'https://onwaymarket.in/cb',
          [forbidden]: '234567890123',
        }).success,
        `GovtIdVerificationInitRequest must reject field '${forbidden}'`,
      ).toBe(false);

      expect(
        GovtIdVerificationStatusDtoSchema.safeParse({
          verificationId: UUID_1,
          status: 'VERIFIED',
          providerRef: 'digilocker_ref_9f8e7d6c5b4a',
          maskedTarget: 'XXXX-XXXX-4210',
          verifiedAt: NOW,
          [forbidden]: 'ABCDE1234F',
        }).success,
        `GovtIdVerificationStatusDto must reject field '${forbidden}'`,
      ).toBe(false);
    }

    // Raw 12-digit Aadhaar or 10-char PAN smuggled inside maskedTarget or providerRef is ALSO rejected!
    expect(
      GovtIdVerificationStatusDtoSchema.safeParse({
        verificationId: UUID_1,
        status: 'VERIFIED',
        providerRef: 'digilocker_ref_9f8e7d6c5b4a',
        maskedTarget: '2345 6789 0123',
        verifiedAt: NOW,
      }).success,
    ).toBe(false);

    expect(
      GovtIdVerificationStatusDtoSchema.safeParse({
        verificationId: UUID_1,
        status: 'VERIFIED',
        providerRef: 'digilocker_ref_9f8e7d6c5b4a',
        maskedTarget: 'ABCDE1234F',
        verifiedAt: NOW,
      }).success,
    ).toBe(false);

    expect(
      GovtIdVerificationStatusDtoSchema.safeParse({
        verificationId: UUID_1,
        status: 'VERIFIED',
        providerRef: 'pan_ABCDE1234F',
        maskedTarget: 'XXXXX1234X',
        verifiedAt: NOW,
      }).success,
    ).toBe(false);
  });
});
