import { describe, expect, it } from 'vitest';
import {
  AiChatSseEventDtoSchema,
  AiDraftJobDtoSchema,
  AnswerQuestionRequestSchema,
  ApproveAgentActionRequestSchema,
  BoostCheckoutResponseSchema,
  BoostPlanDtoSchema,
  ConnectedOAuthClientsResponseSchema,
  CounterOfferRequestSchema,
  CreateAiDraftRequestSchema,
  CreateBoostCheckoutRequestSchema,
  CreateOfferRequestSchema,
  CreateQuestionRequestSchema,
  HeatmapCellDtoSchema,
  HeatmapQuerySchema,
  HeatmapResponseSchema,
  ImageSearchResponseSchema,
  InternalMcpWriteRequestSchema,
  ListingQuestionDtoSchema,
  MAX_AI_DRAFT_MEDIA_IDS,
  MIN_HEATMAP_K_ANONYMITY,
  MaskedCallInitiateRequestSchema,
  MaskedCallResponseSchema,
  MeBoostsResponseSchema,
  OAuthAuthorizeDecisionRequestSchema,
  OAuthAuthorizeRequestSchema,
  OAuthDcrRequestSchema,
  OAuthRevokeRequestSchema,
  OAuthTokenRequestSchema,
  OFFER_DEFAULT_EXPIRY_HOURS,
  PaymentWebhookPayloadDtoSchema,
  PriceEstimateRequestSchema,
  PriceTrendQuerySchema,
  RejectAgentActionRequestSchema,
} from '../src/index.js';

const UUID = '3f2b8c1e-5a4d-4b6e-9c7a-1d2e3f4a5b6c';
const UUID_2 = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const NOW = '2026-12-22T12:00:00.000Z';
const DIGEST = 'a'.repeat(64);
const PKCE_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

describe('Phase 2 DTOs — Offers & Masked Calling', () => {
  it('defaults offer expiry to 48h and supports exchange notes', () => {
    const parsed = CreateOfferRequestSchema.parse({
      amountInr: 45000,
      note: 'Can pick up today',
      exchangeText: 'Willing to swap with iPad Air + cash',
    });
    expect(parsed.expiresInHours).toBe(OFFER_DEFAULT_EXPIRY_HOURS);
    expect(parsed.expiresInHours).toBe(48);
    expect(parsed.exchangeText).toContain('iPad Air');
  });

  it('rejects non-integer, zero, or negative offer amounts', () => {
    expect(CreateOfferRequestSchema.safeParse({ amountInr: 0 }).success).toBe(false);
    expect(CreateOfferRequestSchema.safeParse({ amountInr: -100 }).success).toBe(false);
    expect(CreateOfferRequestSchema.safeParse({ amountInr: 100.5 }).success).toBe(false);
    expect(CounterOfferRequestSchema.safeParse({ amountInr: 0 }).success).toBe(false);
  });

  it('validates MaskedCallInitiateRequest requires conversationId or listingId', () => {
    expect(MaskedCallInitiateRequestSchema.safeParse({}).success).toBe(false);
    expect(
      MaskedCallInitiateRequestSchema.safeParse({ conversationId: UUID }).success,
    ).toBe(true);
    expect(
      MaskedCallInitiateRequestSchema.safeParse({ listingId: UUID }).success,
    ).toBe(true);
    expect(
      MaskedCallResponseSchema.safeParse({
        callId: UUID,
        maskedNumber: '+914842000123',
        status: 'INITIATED',
        expiresAt: NOW,
      }).success,
    ).toBe(true);
  });
});

describe('Phase 2 DTOs — Listing Q&A', () => {
  it('validates question creation and answer bounds', () => {
    expect(CreateQuestionRequestSchema.safeParse({ body: 'hi' }).success).toBe(false);
    expect(
      CreateQuestionRequestSchema.safeParse({
        body: 'Is the battery health above 85%?',
        isAnonymous: true,
      }).success,
    ).toBe(true);
    expect(AnswerQuestionRequestSchema.safeParse({ answer: 'y' }).success).toBe(false);
    expect(
      AnswerQuestionRequestSchema.safeParse({ answer: 'Yes, currently at 89%.' }).success,
    ).toBe(true);
  });

  it('accepts ListingQuestionDto without PII fields', () => {
    const res = ListingQuestionDtoSchema.safeParse({
      id: UUID,
      listingId: UUID_2,
      asker: {
        id: UUID,
        displayName: 'Anu',
        avatarUrl: null,
        verifications: ['PHONE'],
      },
      body: 'Available for viewing on Sunday?',
      answer: 'Yes after 10 AM.',
      answeredBy: {
        id: UUID_2,
        displayName: 'Ravi',
        avatarUrl: null,
        verifications: ['PHONE'],
      },
      answeredAt: NOW,
      isPinned: false,
      isVisible: true,
      createdAt: NOW,
      updatedAt: NOW,
    });
    expect(res.success).toBe(true);
  });
});

describe('Phase 2 DTOs — Market Intel & k-Anonymous Heatmap', () => {
  it('validates price estimate and trend queries', () => {
    expect(
      PriceEstimateRequestSchema.safeParse({
        categoryKey: 'gadgets.mobile',
        point: { lat: 9.9312, lng: 76.2673 },
        askingPriceInr: 42000,
      }).success,
    ).toBe(true);
    expect(
      PriceTrendQuerySchema.safeParse({
        categoryKey: 'motors.car',
        months: 12,
      }).success,
    ).toBe(true);
    expect(
      PriceTrendQuerySchema.safeParse({
        categoryKey: 'motors.car',
        months: 99,
      }).success,
    ).toBe(false);
  });

  it('enforces k-anonymity suppression invariant on heatmap cells', () => {
    expect(MIN_HEATMAP_K_ANONYMITY).toBe(5);
    expect(
      HeatmapQuerySchema.safeParse({
        bbox: '76.1,9.8,76.4,10.1',
        metric: 'MEDIAN_PRICE',
      }).success,
    ).toBe(true);

    // Suppressed cell must have null value and medianInr
    expect(
      HeatmapCellDtoSchema.safeParse({
        cellId: 'h3:87618924fffffff',
        center: { lat: 9.93, lng: 76.26 },
        metric: 'MEDIAN_PRICE',
        value: null,
        medianInr: null,
        sampleCount: 3,
        suppressed: true,
      }).success,
    ).toBe(true);

    expect(
      HeatmapCellDtoSchema.safeParse({
        cellId: 'h3:87618924fffffff',
        center: { lat: 9.93, lng: 76.26 },
        metric: 'MEDIAN_PRICE',
        value: 50000,
        medianInr: 50000,
        sampleCount: 3,
        suppressed: true,
      }).success,
    ).toBe(false);

    expect(
      HeatmapResponseSchema.safeParse({
        metric: 'MEDIAN_PRICE',
        resolution: 7,
        kThreshold: 5,
        cells: [],
        suppressedCellCount: 0,
        generatedAt: NOW,
      }).success,
    ).toBe(true);
  });
});

describe('Phase 2 DTOs — AI Drafts, Image Search & SSE Events', () => {
  it('enforces AI draft media bounds and parses bilingual suggestions', () => {
    expect(
      CreateAiDraftRequestSchema.safeParse({
        mediaIds: [],
      }).success,
    ).toBe(false);
    expect(
      CreateAiDraftRequestSchema.safeParse({
        mediaIds: Array.from({ length: MAX_AI_DRAFT_MEDIA_IDS + 1 }, () => UUID),
      }).success,
    ).toBe(false);

    const job = AiDraftJobDtoSchema.safeParse({
      id: UUID,
      status: 'SUCCEEDED',
      mediaIds: [UUID_2],
      suggestion: {
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        condition: 'LIKE_NEW',
        title: { en: 'iPhone 14 128GB', ml: 'ഐഫോൺ 14 128GB' },
        description: { en: 'Mint condition with box', ml: 'ബോക്സോടെ മികച്ച അവസ്ഥയിൽ' },
        suggestedPriceInr: 48000,
        attributes: { brand: 'Apple', storage_gb: 128 },
        confidenceMap: { categoryKey: 0.96, suggestedPriceInr: 0.81 },
        qualityWarnings: [
          {
            code: 'BLURRY_COVER',
            severity: 'WARNING',
            message: 'First image appears slightly blurry.',
            field: 'mediaIds',
          },
        ],
      },
      createdAt: NOW,
      updatedAt: NOW,
      completedAt: NOW,
    });
    expect(job.success).toBe(true);
  });

  it('validates visual image search response and all AI chat SSE event variants', () => {
    expect(
      ImageSearchResponseSchema.safeParse({
        queryMediaId: UUID,
        matches: [],
        modelVersion: 'clip-vit-b32-v1',
        tookMs: 42,
      }).success,
    ).toBe(true);

    const events = [
      { event: 'text_delta', data: { delta: 'Hello ', sequence: 0 } },
      { event: 'tool_call', data: { callId: 'c1', tool: 'search_listings', status: 'STARTED' } },
      { event: 'listing_cards', data: { listings: [] } },
      {
        event: 'hitl_confirm',
        data: {
          agentActionId: UUID,
          kind: 'SEND_OFFER',
          summary: 'Send ₹42,000 offer',
          payloadDigest: DIGEST,
          expiresAt: NOW,
        },
      },
      { event: 'done', data: { sessionId: UUID, requestId: 'req-1', finishReason: 'stop' } },
      { event: 'error', data: { code: 'RATE_LIMITED', message: 'Slow down', retryable: true } },
    ];
    for (const ev of events) {
      expect(AiChatSseEventDtoSchema.safeParse(ev).success, ev.event).toBe(true);
    }
    expect(
      AiChatSseEventDtoSchema.safeParse({ event: 'unknown_event', data: {} }).success,
    ).toBe(false);
  });
});

describe('Phase 2 DTOs — Boosts & Payment Webhooks', () => {
  it('validates boost plans, checkout, webhook payload, and active boost summary', () => {
    expect(
      BoostPlanDtoSchema.safeParse({
        plan: 'BOOST_7D',
        name: { en: '7-Day Boost', ml: '7 ദിവസത്തെ ബൂസ്റ്റ്' },
        description: { en: 'Higher ranking for 7 days', ml: '7 ദിവസം മുകളിൽ കാണിക്കും' },
        durationDays: 7,
        priceInr: 199,
        features: ['Top of search results'],
        recommended: true,
      }).success,
    ).toBe(true);

    expect(
      CreateBoostCheckoutRequestSchema.safeParse({
        listingId: UUID,
        plan: 'TOP_7D',
      }).success,
    ).toBe(true);

    expect(
      BoostCheckoutResponseSchema.safeParse({
        boostId: UUID,
        paymentId: UUID_2,
        listingId: UUID,
        plan: 'BOOST_3D',
        provider: 'RAZORPAY',
        providerOrderId: 'order_12345',
        amountInr: 99,
        status: 'PENDING',
        checkoutUrl: 'https://checkout.example.com/pay/123',
        expiresAt: NOW,
      }).success,
    ).toBe(true);

    expect(
      PaymentWebhookPayloadDtoSchema.safeParse({
        provider: 'RAZORPAY',
        eventId: 'evt_001',
        eventType: 'payment.captured',
        providerOrderId: 'order_12345',
        providerPaymentId: 'pay_67890',
        amountInr: 99,
        status: 'PAID',
        occurredAt: NOW,
        signature: 'sig_abc',
      }).success,
    ).toBe(true);

    expect(
      MeBoostsResponseSchema.safeParse({
        active: [],
        history: [],
      }).success,
    ).toBe(true);
  });
});

describe('Phase 2 DTOs — OAuth 2.1 + PKCE (S256 only)', () => {
  it('accepts S256 and strictly rejects plain PKCE method', () => {
    const base = {
      response_type: 'code' as const,
      client_id: 'sx_client_1234',
      redirect_uri: 'https://client.example.com/callback',
      scope: 'listings:read offers:write',
      state: 'random_state_1234',
      code_challenge: PKCE_VERIFIER,
    };
    expect(
      OAuthAuthorizeRequestSchema.safeParse({
        ...base,
        code_challenge_method: 'S256',
      }).success,
    ).toBe(true);
    expect(
      OAuthAuthorizeRequestSchema.safeParse({
        ...base,
        code_challenge_method: 'plain',
      }).success,
    ).toBe(false);
    expect(
      OAuthAuthorizeDecisionRequestSchema.safeParse({
        approved: true,
        client_id: 'sx_client_1234',
        redirect_uri: 'https://client.example.com/callback',
        scopes: ['listings:read'],
        state: 'random_state_1234',
        code_challenge: PKCE_VERIFIER,
        code_challenge_method: 'plain',
      }).success,
    ).toBe(false);
  });

  it('validates DCR, token exchange, revoke, and connected clients list', () => {
    expect(
      OAuthDcrRequestSchema.safeParse({
        client_name: 'My MCP Client',
        redirect_uris: ['https://client.example.com/cb'],
      }).success,
    ).toBe(true);
    expect(
      OAuthTokenRequestSchema.safeParse({
        grant_type: 'authorization_code',
        code: 'auth_code_1234567890',
        redirect_uri: 'https://client.example.com/cb',
        client_id: 'sx_client_1234',
        code_verifier: PKCE_VERIFIER,
      }).success,
    ).toBe(true);
    expect(
      OAuthRevokeRequestSchema.safeParse({ token: 'tok_12345678' }).success,
    ).toBe(true);
    expect(
      ConnectedOAuthClientsResponseSchema.safeParse({
        clients: [
          {
            id: UUID,
            clientId: 'sx_client_1234',
            clientName: 'Claude Desktop',
            scopes: ['listings:read', 'offers:write'],
            lastUsedAt: null,
            createdAt: NOW,
            expiresAt: null,
          },
        ],
      }).success,
    ).toBe(true);
  });
});

describe('Phase 2 DTOs — HITL Agent Actions & Internal MCP Write Envelopes', () => {
  it('validates payloadDigest format on approve and internal write envelopes', () => {
    expect(
      ApproveAgentActionRequestSchema.safeParse({
        amountInr: 41000,
        payloadDigest: DIGEST,
      }).success,
    ).toBe(true);
    expect(
      ApproveAgentActionRequestSchema.safeParse({
        payloadDigest: 'not-a-sha256-digest',
      }).success,
    ).toBe(false);
    expect(
      RejectAgentActionRequestSchema.safeParse({ reason: 'Price too low' }).success,
    ).toBe(true);
    expect(
      InternalMcpWriteRequestSchema.safeParse({
        userId: UUID,
        tokenId: UUID_2,
        clientName: 'Claude',
        scopes: ['offers:write'],
        kind: 'SEND_OFFER',
        idempotencyKey: 'idem_12345678',
        summary: 'Propose offer of ₹41,000',
        payload: { listingId: UUID, amountInr: 41000 },
        payloadDigest: DIGEST,
      }).success,
    ).toBe(true);
  });
});
