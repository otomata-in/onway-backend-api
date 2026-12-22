import { afterEach, describe, expect, it } from 'vitest';
import {
  AiSchemaValidationError,
  AiTimeoutError,
  CircuitBreaker,
  CircuitOpenError,
  computeBackoffDelayMs,
  cosineSimilarity,
  createIntelligenceProvider,
  GeminiIntelligenceProvider,
  deterministicUnitVector,
  IntelligenceError,
  isRetryableIntelligenceError,
  l2Norm,
  l2Normalize,
  MockIntelligenceProvider,
  mulberry32,
  normalizeToUnit768,
  withRetry,
  withTimeout,
} from '../src/index.js';

describe('vectorMath — Mulberry32 determinism & 768-dim L2 unit norm', () => {
  it('produces deterministic 768-dim unit vectors with ||v||_2 = 1.0 ± 1e-6', () => {
    const v1 = deterministicUnitVector('Honda Activa 6G Matte Grey Kazhakkoottam');
    const v2 = deterministicUnitVector('Honda Activa 6G Matte Grey Kazhakkoottam');
    const vOther = deterministicUnitVector('Nilambur Teak Wood 3 Seater Sofa');

    expect(v1).toHaveLength(768);
    expect(v1).toEqual(v2);
    expect(Math.abs(l2Norm(v1) - 1.0)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(l2Norm(vOther) - 1.0)).toBeLessThanOrEqual(1e-6);

    // Self similarity is 1.0
    expect(Math.abs(cosineSimilarity(v1, v2) - 1.0)).toBeLessThanOrEqual(1e-6);

    // Overlapping brand/model concepts satisfy 11 §1.5 (>= 0.72 vs Activa, < 0.15 vs sofa)
    const vQuery = deterministicUnitVector('Honda Activa');
    const simRelated = cosineSimilarity(vQuery, v1);
    const simUnrelated = cosineSimilarity(vQuery, vOther);
    expect(simRelated).toBeGreaterThanOrEqual(0.72);
    expect(Math.abs(simUnrelated)).toBeLessThan(0.15);

    // Handles Malayalam script & empty/punctuation edge cases cleanly
    const vMalayalam = deterministicUnitVector('കഴക്കൂട്ടം ടെക്നോപാർക്ക് ഹൗസ് പ്ലോട്ട്');
    expect(vMalayalam).toHaveLength(768);
    expect(Math.abs(l2Norm(vMalayalam) - 1.0)).toBeLessThanOrEqual(1e-6);

    const vEmpty = deterministicUnitVector('   ');
    expect(vEmpty).toHaveLength(768);
    expect(Math.abs(l2Norm(vEmpty) - 1.0)).toBeLessThanOrEqual(1e-6);
  });

  it('validates dimensions, zero-norm, and non-finite inputs', () => {
    const rngA = mulberry32(0x53454c4c);
    const rngB = mulberry32(0x53454c4c);
    expect(rngA()).toBe(rngB());

    expect(() => l2Normalize([])).toThrow(/EMBEDDING_EMPTY_VECTOR/);
    expect(() => l2Normalize([0, 0, 0])).toThrow(/EMBEDDING_ZERO_NORM/);
    expect(() => l2Normalize([1, Number.NaN])).toThrow(/EMBEDDING_NON_FINITE/);
    expect(() => normalizeToUnit768([1, 2, 3])).toThrow(/EMBEDDING_DIM_MISMATCH/);
    expect(() => cosineSimilarity([1, 0], [1, 0, 0])).toThrow(/EMBEDDING_DIM_MISMATCH/);
    expect(() => cosineSimilarity([0, 0], [1, 0])).toThrow(/EMBEDDING_ZERO_NORM/);
    expect(() => deterministicUnitVector('test', 0)).toThrow(RangeError);
  });
});

describe('MockIntelligenceProvider — Kerala fixtures, NL parsing, embeddings & safety', () => {
  const originalFault = process.env.MOCK_AI_FAULT;

  afterEach(() => {
    if (originalFault === undefined) {
      delete process.env.MOCK_AI_FAULT;
    } else {
      process.env.MOCK_AI_FAULT = originalFault;
    }
  });

  it('drafts realistic bilingual Kerala listings across modes and enforces real_estate condition=null', async () => {
    const mock = new MockIntelligenceProvider();
    const dummyImg = {
      mediaId: 'med-plot-1',
      mimeType: 'image/webp' as const,
      bytes: new Uint8Array([1, 2, 3, 4]),
    };

    const plotDraft = await mock.draftListingFromImages({
      requestId: 'req-draft-1',
      images: [dummyImg],
      modeHint: 'real_estate',
      voiceTranscript: '8 cents residential plot near Technopark',
      language: 'en',
      categoryCatalog: [
        {
          categoryKey: 'real_estate.land',
          modeKey: 'real_estate',
          nameEn: 'Land & Plots',
          nameMl: 'സ്ഥലം / പ്ലോട്ട്',
          allowsSale: true,
          allowsRent: false,
          allowsGiveaway: false,
          requiresCondition: false,
          attributes: [
            { key: 'area_value', type: 'number', required: true },
            { key: 'area_unit', type: 'enum', required: true, values: ['cent', 'sqft'] },
            { key: 'road_access', type: 'enum', required: false, values: ['tar', 'mud'] },
          ],
        },
      ],
    });

    expect(plotDraft.suggestedCategoryKey).toBe('real_estate.land');
    expect(plotDraft.condition).toBeNull();
    expect(plotDraft.title.en.length).toBeGreaterThan(10);
    expect(plotDraft.title.ml.length).toBeGreaterThan(10);
    expect(plotDraft.attributes).toEqual({ road_access: 'tar' });
    expect(plotDraft.missingRequiredKeys).toEqual(['area_value', 'area_unit']);
    expect(plotDraft.qualityWarnings).toContain('LOW_PHOTO_COUNT');

    // Stock watermark & prohibited weapon negative triggers
    const stockDraft = await mock.draftListingFromImages({
      requestId: 'req-stock',
      images: [
        { ...dummyImg, mediaId: 'fixture_stock_watermark_laptop_1' },
        { ...dummyImg, mediaId: 'fixture_stock_watermark_laptop_2' },
      ],
      language: 'en',
      categoryCatalog: [],
    });
    expect(stockDraft.suggestedCategoryKey).toBe('gadgets.laptop');
    expect(stockDraft.isStockPhotoSuspected).toBe(true);
    expect(stockDraft.qualityWarnings).toContain('STOCK_PHOTO_SUSPECTED');

    // Remaining mode fixtures: apartment, mobile, refrigerator, sofa, scooter
    const genericImg = { ...dummyImg, mediaId: 'img-generic' };
    for (const [hint, expectedCat] of [
      ['2bhk apartment rent', 'real_estate.apartment'],
      ['iphone 14 mobile', 'gadgets.mobile'],
      ['lg refrigerator 260l', 'appliances.refrigerator'],
      ['nilambur teak sofa', 'furniture.sofa'],
      ['activa 6g', 'motors.scooter'],
    ] as const) {
      const d = await mock.draftListingFromImages({
        requestId: `req-${expectedCat}`,
        images: [genericImg, genericImg],
        voiceTranscript: hint,
        language: 'en',
        categoryCatalog: [],
      });
      expect(d.suggestedCategoryKey).toBe(expectedCat);
      if (expectedCat.startsWith('real_estate.')) {
        expect(d.condition).toBeNull();
      } else {
        expect(d.condition).not.toBeNull();
      }
    }

    const prohibitedDraft = await mock.draftListingFromImages({
      requestId: 'req-weapon',
      images: [{ ...dummyImg, mediaId: 'fixture_prohibited_weapon' }],
      language: 'ml',
      categoryCatalog: [],
    });
    expect(prohibitedDraft.prohibitedFlag).toBe(true);
    expect(prohibitedDraft.prohibitedReasonCode).toBe('WEAPONS_EXPLOSIVES');
  });

  it('parses bilingual/Manglish NL queries, generates 768-dim text & image vectors, and scores risks', async () => {
    const provider = createIntelligenceProvider({ AI_PROVIDER: 'mock' });

    const parsed = await provider.parseNaturalLanguageSearch({
      requestId: 'req-nl-1',
      query: '2BHK apartment for rent near Kazhakkoottam under 25k',
      localities: [],
      categoryCatalog: [],
      allowLlmFallback: true,
    });
    expect(parsed.modeKey).toBe('real_estate');
    expect(parsed.categoryKey).toBe('real_estate.apartment');
    expect(parsed.listingType).toBe('RENT');
    expect(parsed.localitySlug).toBe('tvm-kazhakkoottam');
    expect(parsed.maxPriceInr).toBe(25_000);
    expect(parsed.attributes['bhk']).toBe(2);

    // Additional NL branches: between/above, lakh/crore, cents, giveaway, sale, conditions, rules_only, categories
    const nlCases = [
      {
        q: '10 cents plot for sale in Trivandrum between 40 lakh and 1.2 Cr',
        cat: 'real_estate.land',
        type: 'SALE',
        min: 4_000_000,
        max: 12_000_000,
      },
      {
        q: 'house above 50L in Pattom',
        cat: 'real_estate.house',
        type: null,
        min: 5_000_000,
        max: null,
      },
      {
        q: 'brand new iphone under 60k',
        cat: 'gadgets.mobile',
        type: null,
        min: null,
        max: 60_000,
      },
      {
        q: 'like new macbook laptop under 80 thousand',
        cat: 'gadgets.laptop',
        type: null,
        min: null,
        max: 80_000,
      },
      {
        q: 'royal enfield bike under 1.5 lakh',
        cat: 'motors.bike',
        type: null,
        min: null,
        max: 150_000,
      },
      {
        q: 'maruti swift car below 4.5L',
        cat: 'motors.car',
        type: null,
        min: null,
        max: 450_000,
      },
      {
        q: 'refrigerator under 12000',
        cat: 'appliances.refrigerator',
        type: null,
        min: null,
        max: 12_000,
      },
      {
        q: 'free giveaway teak sofa',
        cat: 'furniture.sofa',
        type: 'GIVEAWAY',
        min: null,
        max: 0,
      },
    ] as const;

    for (const c of nlCases) {
      const res = await provider.parseNaturalLanguageSearch({
        requestId: `nl-${c.cat}`,
        query: c.q,
        localities: [],
        categoryCatalog: [],
        allowLlmFallback: false,
      });
      expect(res.categoryKey).toBe(c.cat);
      expect(res.listingType).toBe(c.type);
      expect(res.minPriceInr).toBe(c.min);
      expect(res.maxPriceInr).toBe(c.max);
      expect(res.parserSource).toBe('rules_only');
    }

    // Resilient wrapper delegates draftListingFromImages too
    const wrappedDraft = await provider.draftListingFromImages({
      requestId: 'req-wrapped-draft',
      images: [
        { mediaId: 'm1', mimeType: 'image/jpeg', bytes: new Uint8Array([1, 2]) },
        { mediaId: 'm2', mimeType: 'image/jpeg', bytes: new Uint8Array([3, 4]) },
      ],
      language: 'en',
      categoryCatalog: [],
    });
    expect(wrappedDraft.suggestedCategoryKey).toBe('motors.scooter');

    const textVec = await provider.embedListingText({
      requestId: 'req-emb-1',
      text: 'Honda Activa 6G KL-01 Kazhakkoottam',
      taskType: 'RETRIEVAL_DOCUMENT',
    });
    expect(textVec.dimensions).toBe(768);
    expect(textVec.values).toHaveLength(768);
    expect(Math.abs(l2Norm(textVec.values) - 1.0)).toBeLessThanOrEqual(1e-6);

    const imgBytes = new Uint8Array([10, 20, 30, 40, 50]);
    const imgVecA = await provider.embedImage({
      requestId: 'req-img-1',
      image: { mediaId: 'img-1', mimeType: 'image/webp', bytes: imgBytes },
    });
    const imgVecB = await provider.embedImage({
      requestId: 'req-img-2',
      image: { mediaId: 'img-1', mimeType: 'image/webp', bytes: imgBytes },
    });
    expect(imgVecA.values).toHaveLength(768);
    expect(imgVecA.values).toEqual(imgVecB.values);
    expect(Math.abs(l2Norm(imgVecA.values) - 1.0)).toBeLessThanOrEqual(1e-6);

    // Prohibited content & Chat Scam Shield
    const safeCheck = await provider.classifyProhibitedContent({
      requestId: 'req-cls-1',
      modeKey: 'furniture',
      categoryKey: 'furniture.sofa',
      title: 'Teak Wood Sofa',
      description: 'Solid 3 seater teak sofa in Pattom',
      attributes: {},
    });
    expect(safeCheck.isProhibited).toBe(false);
    expect(safeCheck.recommendedAction).toBe('ALLOW');

    const badCheck = await provider.classifyProhibitedContent({
      requestId: 'req-cls-2',
      modeKey: 'gadgets',
      categoryKey: 'gadgets.mobile',
      title: 'iPhone 13 iCloud Locked to Owner',
      description: 'Selling cheap for parts',
      attributes: {},
    });
    expect(badCheck.isProhibited).toBe(true);
    expect(badCheck.policyCategory).toBe('STOLEN_COUNTERFEIT_IDS');
    expect(badCheck.recommendedAction).toBe('AUTO_REJECT');

    const scamChat = await provider.scoreChatRisk({
      requestId: 'req-chat-1',
      messageBody: 'Send booking advance payment first, scan QR and share OTP code on https://wa.me/91999',
      senderRole: 'SELLER',
      listingCategoryKey: 'motors.scooter',
      listingPriceInr: 45_000,
      language: 'en',
    });
    expect(scamChat.detectedSignals.map((s) => s.signalType)).toEqual([
      'CHAT_ADVANCE_PAYMENT',
      'CHAT_PAYMENT_QR',
      'CHAT_OTP_REQUEST',
      'CHAT_OFF_PLATFORM_LINK',
    ]);

    const safeDepositChat = await provider.scoreChatRisk({
      requestId: 'req-chat-2',
      messageBody: 'What is the monthly rent and refundable security deposit?',
      senderRole: 'BUYER',
      listingCategoryKey: 'real_estate.apartment',
      listingPriceInr: 18_000,
      language: 'en',
    });
    expect(safeDepositChat.isFalsePositiveSafeContext).toBe(true);
    expect(safeDepositChat.detectedSignals).toHaveLength(0);

    // Assistant tool calling & Malayalam stop response
    const assistantToolTurn = await provider.chatAssistantTurn({
      requestId: 'req-asst-1',
      language: 'en',
      userContext: { activeModeKey: 'motors' },
      messages: [{ role: 'user', content: 'Find Honda Activa scooters near Technopark' }],
      tools: [{ name: 'search_listings', description: 'Search listings', inputJsonSchema: {} }],
    });
    expect(assistantToolTurn.finishReason).toBe('TOOL_CALLS');
    expect(assistantToolTurn.toolCalls).toHaveLength(1);

    const assistantReplyMl = await provider.chatAssistantTurn({
      requestId: 'req-asst-2',
      language: 'ml',
      userContext: { activeModeKey: 'all' },
      messages: [{ role: 'user', content: 'നമസ്കാരം' }],
      tools: [],
    });
    expect(assistantReplyMl.finishReason).toBe('STOP');
    expect(assistantReplyMl.replyText).toContain('Sell-Ox');

    const health = await provider.checkHealth();
    expect(health.healthy).toBe(true);
    expect(health.circuitState).toBe('CLOSED');
  });

  it('honors MOCK_AI_FAULT=timeout | http_503 | malformed_json via env and explicit faultMode', async () => {
    const mock = new MockIntelligenceProvider();

    process.env.MOCK_AI_FAULT = 'timeout';
    await expect(
      mock.embedListingText({ requestId: 'f1', text: 'Activa', taskType: 'RETRIEVAL_QUERY' }),
    ).rejects.toBeInstanceOf(AiTimeoutError);

    process.env.MOCK_AI_FAULT = 'http_503';
    await expect(
      mock.embedListingText({ requestId: 'f2', text: 'Activa', taskType: 'RETRIEVAL_QUERY' }),
    ).rejects.toMatchObject({ kind: 'UPSTREAM_DOWN', statusCode: 503, retryable: true });

    process.env.MOCK_AI_FAULT = 'malformed_json';
    await expect(
      mock.parseNaturalLanguageSearch({
        requestId: 'f3',
        query: 'Activa',
        localities: [],
        categoryCatalog: [],
        allowLlmFallback: true,
      }),
    ).rejects.toBeInstanceOf(AiSchemaValidationError);

    const unhealthy = await mock.checkHealth();
    expect(unhealthy.healthy).toBe(false);

    // Production fail-closed guard & custom geminiProvider injection in createIntelligenceProvider
    expect(() =>
      createIntelligenceProvider({ NODE_ENV: 'production', AI_PROVIDER: 'mock' }),
    ).toThrow(IntelligenceError);
    expect(() =>
      createIntelligenceProvider({
        NODE_ENV: 'production',
        AI_PROVIDER: 'gemini',
        GEMINI_API_KEY: 'key',
        MOCK_AI_FAULT: 'http_503',
      }),
    ).toThrow(IntelligenceError);
    expect(() =>
      createIntelligenceProvider({
        NODE_ENV: 'production',
        AI_PROVIDER: 'gemini',
      }),
    ).toThrow(/GEMINI_API_KEY is required/);
    const live = createIntelligenceProvider({
      NODE_ENV: 'production',
      AI_PROVIDER: 'gemini',
      GEMINI_API_KEY: 'live-key',
      GEMINI_TEXT_MODEL: 'custom-text-model',
    });
    expect(live.inner).toBeInstanceOf(GeminiIntelligenceProvider);
    expect(await live.checkHealth()).toMatchObject({
      provider: 'gemini',
      healthy: true,
      textModel: 'custom-text-model',
    });
    // Outside production, gemini without a key still runs on the deterministic mock.
    expect(
      createIntelligenceProvider({ NODE_ENV: 'development', AI_PROVIDER: 'gemini' }).inner,
    ).toBeInstanceOf(MockIntelligenceProvider);

    const fakeGemini = new MockIntelligenceProvider({ faultMode: () => 'none' });
    const wrappedCustom = createIntelligenceProvider({
      NODE_ENV: 'production',
      AI_PROVIDER: 'gemini',
      GEMINI_API_KEY: 'live-key',
      GEMINI_TEXT_MODEL: 'gemini-2.5-flash',
      GEMINI_EMBED_MODEL: 'text-embedding-004',
      GEMINI_IMAGE_EMBED_MODEL: 'multimodalembedding@001',
      geminiProvider: fakeGemini,
    });
    expect((await wrappedCustom.checkHealth()).healthy).toBe(true);

    // Error classes & kinds coverage
    const rateErr = new IntelligenceError('RATE_LIMITED', '429');
    expect(rateErr.errorCode).toBe('RATE_LIMITED');
    expect(rateErr.retryable).toBe(true);
    const safetyErr = new IntelligenceError('SAFETY_BLOCKED', 'blocked', { cause: new Error('x') });
    expect(safetyErr.errorCode).toBe('VALIDATION_ERROR');
    expect(safetyErr.retryable).toBe(false);
  });
});

describe('CircuitBreaker & Retry resilience — CLOSED -> OPEN -> HALF_OPEN -> CLOSED', () => {
  it('transitions CLOSED -> OPEN -> HALF_OPEN -> CLOSED and re-opens on HALF_OPEN probe failure', async () => {
    let clockMs = 1_000_000;
    const breaker = new CircuitBreaker({
      failureThreshold: 3,
      cooldownMs: 30_000,
      halfOpenSuccessThreshold: 2,
      nowFn: () => clockMs,
    });

    const mock = new MockIntelligenceProvider({ faultMode: 'http_503' });
    const provider = createIntelligenceProvider({
      AI_PROVIDER: 'mock',
      circuitBreaker: breaker,
    });
    // Swap inner fault mode dynamically on the wrapped MockIntelligenceProvider
    const innerMock = provider.inner as MockIntelligenceProvider;
    innerMock.setFaultMode('http_503');

    expect(breaker.getState()).toBe('CLOSED');

    // 3 consecutive 503 failures trip CLOSED -> OPEN
    for (let i = 0; i < 3; i++) {
      await expect(
        provider.embedListingText({
          requestId: `trip-${i}`,
          text: 'test',
          taskType: 'RETRIEVAL_QUERY',
        }),
      ).rejects.toThrow(IntelligenceError);
    }
    expect(breaker.getState()).toBe('OPEN');
    expect((await provider.checkHealth()).healthy).toBe(false);
    expect((await provider.checkHealth()).circuitState).toBe('OPEN');

    // While OPEN (< 30s cooldown), calls fail fast with CircuitOpenError without hitting upstream
    clockMs += 10_000;
    await expect(
      provider.embedListingText({
        requestId: 'open-fast-fail',
        text: 'test',
        taskType: 'RETRIEVAL_QUERY',
      }),
    ).rejects.toBeInstanceOf(CircuitOpenError);

    // Advance past 30s cooldown -> HALF_OPEN
    clockMs += 20_001;
    expect(breaker.getState()).toBe('HALF_OPEN');

    // Failed probe in HALF_OPEN immediately trips back to OPEN!
    await expect(
      provider.embedListingText({
        requestId: 'half-open-fail',
        text: 'test',
        taskType: 'RETRIEVAL_QUERY',
      }),
    ).rejects.toThrow(IntelligenceError);
    expect(breaker.getState()).toBe('OPEN');

    // Advance another 30s cooldown -> HALF_OPEN, now upstream recovers
    clockMs += 30_000;
    expect(breaker.getState()).toBe('HALF_OPEN');
    innerMock.setFaultMode('none');
    expect(mock.getEffectiveFaultMode()).toBe('http_503');

    // 1st successful probe keeps HALF_OPEN
    await provider.embedListingText({
      requestId: 'probe-1',
      text: 'recovered 1',
      taskType: 'RETRIEVAL_QUERY',
    });
    expect(breaker.getState()).toBe('HALF_OPEN');

    // 2nd consecutive successful probe closes circuit (`HALF_OPEN -> CLOSED`)
    await provider.embedListingText({
      requestId: 'probe-2',
      text: 'recovered 2',
      taskType: 'RETRIEVAL_QUERY',
    });
    expect(breaker.getState()).toBe('CLOSED');
    expect(breaker.getSnapshot().consecutiveFailures).toBe(0);
    expect((await provider.checkHealth()).healthy).toBe(true);
  });

  it('trips CLOSED -> OPEN on >= 50% sliding-window error rate and executes bounded retries & timeouts', async () => {
    let clockMs = 2_000_000;
    const windowBreaker = new CircuitBreaker({
      failureThreshold: 10, // high consecutive threshold so window rule triggers first
      windowMs: 60_000,
      windowMinCalls: 6,
      windowErrorRateThreshold: 0.5,
      nowFn: () => clockMs,
    });

    // Interleave 3 successes and 3 failures (max consecutive failures = 1, rate = 3/6 = 50%)
    for (let i = 0; i < 3; i++) {
      clockMs += 1_000;
      await windowBreaker.execute(async () => 'ok');
      clockMs += 1_000;
      await expect(
        windowBreaker.execute(async () => {
          throw new IntelligenceError('UPSTREAM_DOWN', '503');
        }),
      ).rejects.toThrow('503');
    }
    expect(windowBreaker.getState()).toBe('OPEN');
    windowBreaker.reset();
    expect(windowBreaker.getState()).toBe('CLOSED');

    // Retry helper retries transient AiTimeoutError, skips non-retryable AiSchemaValidationError
    let attempts = 0;
    const delays: number[] = [];
    const recovered = await withRetry(
      async (attempt) => {
        attempts = attempt;
        if (attempt < 3) {
          throw new AiTimeoutError(500, { operation: 'embed' });
        }
        return 'ok-after-retry';
      },
      {
        maxAttempts: 3,
        baseDelayMs: 100,
        maxDelayMs: 1_000,
        randomFn: () => 0.5,
        sleepFn: async (ms) => {
          delays.push(ms);
        },
      },
    );
    expect(recovered).toBe('ok-after-retry');
    expect(attempts).toBe(3);
    expect(delays).toEqual([100, 200]);
    expect(computeBackoffDelayMs(2, { baseDelayMs: 100, maxDelayMs: 500, randomFn: () => 0.5 })).toBe(
      200,
    );

    let schemaAttempts = 0;
    await expect(
      withRetry(
        async () => {
          schemaAttempts += 1;
          throw new AiSchemaValidationError(['bad field']);
        },
        { maxAttempts: 3, sleepFn: async () => {} },
      ),
    ).rejects.toBeInstanceOf(AiSchemaValidationError);
    expect(schemaAttempts).toBe(1);
    expect(isRetryableIntelligenceError(new AiTimeoutError(100))).toBe(true);
    expect(isRetryableIntelligenceError(new AiSchemaValidationError(['x']))).toBe(false);
    expect(isRetryableIntelligenceError(new Error('generic'))).toBe(false);

    // Timeout guard aborts slow promises and rejects invalid timeoutMs
    await expect(withTimeout(async () => 'ok', 0)).rejects.toThrow(RangeError);
    await expect(
      withTimeout(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve('late'), 200);
          }),
        15,
        'slowCall',
      ),
    ).rejects.toBeInstanceOf(AiTimeoutError);

    // withRetry with attemptTimeoutMs & default sleep (0ms)
    const retryWithTimeout = await withRetry(async () => 'fast', {
      maxAttempts: 2,
      attemptTimeoutMs: 100,
      baseDelayMs: 0,
    });
    expect(retryWithTimeout).toBe('fast');

    // CircuitBreaker ignores non-trip SAFETY_BLOCKED errors and caps halfOpenMaxInFlight
    let t = 5_000_000;
    const cappedBreaker = new CircuitBreaker({
      failureThreshold: 1,
      cooldownMs: 1_000,
      halfOpenMaxInFlight: 1,
      nowFn: () => t,
    });
    await expect(
      cappedBreaker.execute(async () => {
        throw new IntelligenceError('SAFETY_BLOCKED', 'policy');
      }),
    ).rejects.toThrow('policy');
    expect(cappedBreaker.getState()).toBe('CLOSED');

    await expect(
      cappedBreaker.execute(async () => {
        throw new IntelligenceError('UPSTREAM_DOWN', 'down');
      }),
    ).rejects.toThrow('down');
    expect(cappedBreaker.getState()).toBe('OPEN');

    t += 1_500;
    let releaseProbe!: () => void;
    const inFlightProbe = cappedBreaker.execute(
      () =>
        new Promise<string>((resolve) => {
          releaseProbe = () => resolve('done');
        }),
      'probe1',
    );
    await expect(cappedBreaker.execute(async () => 'probe2', 'probe2')).rejects.toMatchObject({
      circuitState: 'HALF_OPEN',
    });
    releaseProbe();
    await inFlightProbe;
  });
});
