import { describe, expect, it } from 'vitest';
import { isDomainError } from '../errors/DomainError.js';
import {
  assertPayloadDigestMatches,
  canonicalizeJson,
  computePayloadDigest,
} from '../guards/agentDigest.js';
import {
  assertCounterTurnAllowed,
  assertNotSelfAccept,
  assertNotSelfOffer,
  assertOfferNotExpired,
  assertValidOfferAmount,
  computeOfferExpiresAt,
  isOfferExpired,
  MAX_EXCHANGE_NOTE_LENGTH,
  MAX_OFFER_AMOUNT_INR,
  OFFER_EXPIRY_HOURS,
  sanitizeExchangeNote,
} from '../guards/offerGuards.js';
import {
  assertPromotedCountWithinCap,
  AUTO_HOLD_RISK_THRESHOLD,
  capPromotedPerPage,
  computePhashHammingDistance,
  deriveListingRiskLevel,
  evaluateListingRiskScore,
  MAX_PROMOTED_PER_PAGE,
} from '../guards/riskScoring.js';
import {
  AGENT_ACTION_EXPIRY_HOURS,
  createAgentAction,
  transitionAgentAction,
} from '../machines/agentActionMachine.js';
import {
  AI_DRAFT_MAX_RETRIES,
  createAiDraft,
  transitionAiDraft,
} from '../machines/aiDraftMachine.js';
import {
  BOOST_PLAN_DURATIONS_DAYS,
  createBoostOrder,
  transitionBoost,
} from '../machines/boostMachine.js';
import { createOffer, transitionOffer } from '../machines/offerMachine.js';
import {
  askQuestion,
  MAX_ANSWER_LENGTH,
  MAX_QUESTION_LENGTH,
  transitionQuestion,
} from '../machines/questionMachine.js';
import type { MachineContext } from '../machines/types.js';

const NOW = new Date('2026-04-01T10:00:00.000Z');
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

function userCtx(userId: string, now: Date = NOW, extra?: Partial<NonNullable<MachineContext['actor']>>): MachineContext {
  return {
    now,
    requestId: 'req-p2-test',
    actor: {
      kind: 'USER',
      userId,
      userStatus: 'ACTIVE',
      phoneVerified: true,
      ...extra,
    },
  };
}

function systemCtx(now: Date = NOW, withRequestId = false): MachineContext {
  return {
    now,
    ...(withRequestId ? { requestId: 'req-sys' } : {}),
    actor: { kind: 'SYSTEM_WORKER' },
  };
}

function userCtxNoReq(userId: string, now: Date = NOW): MachineContext {
  return {
    now,
    actor: { kind: 'USER', userId, userStatus: 'ACTIVE', phoneVerified: true },
  };
}

function expectDomainCode(fn: () => unknown, code: string) {
  try {
    fn();
    expect.fail(`Expected DomainError(${code}) to be thrown`);
  } catch (err) {
    expect(isDomainError(err)).toBe(true);
    if (isDomainError(err)) {
      expect(err.code).toBe(code);
    }
  }
}

describe('Phase 2 Guards', () => {
  describe('offerGuards', () => {
    it('enforces OFFER_EXPIRY_HOURS = 48 and expiry checks', () => {
      expect(OFFER_EXPIRY_HOURS).toBe(48);
      const expiresAt = computeOfferExpiresAt(NOW);
      expect(expiresAt.getTime() - NOW.getTime()).toBe(48 * MS_PER_HOUR);
      expect(isOfferExpired(expiresAt, new Date(expiresAt.getTime() - 1))).toBe(false);
      expect(isOfferExpired(expiresAt, expiresAt)).toBe(true);
      expectDomainCode(() => assertOfferNotExpired(expiresAt, expiresAt), 'INVALID_STATE_TRANSITION');
      expectDomainCode(() => computeOfferExpiresAt(NOW, 0), 'VALIDATION_ERROR');
    });

    it('blocks self-offer and self-accept', () => {
      expect(() => assertNotSelfOffer('buyer-1', 'seller-1')).not.toThrow();
      expectDomainCode(() => assertNotSelfOffer('u1', 'u1'), 'FORBIDDEN');
      expect(() => assertNotSelfAccept('seller-1', 'buyer-1')).not.toThrow();
      expectDomainCode(() => assertNotSelfAccept('u1', 'u1'), 'FORBIDDEN');
    });

    it('validates offer amount bounds and integers', () => {
      expect(() => assertValidOfferAmount(1)).not.toThrow();
      expect(() => assertValidOfferAmount(50000, { minAmountInr: 1000, maxAmountInr: 100000 })).not.toThrow();
      expectDomainCode(() => assertValidOfferAmount(0), 'VALIDATION_ERROR');
      expectDomainCode(() => assertValidOfferAmount(-100), 'VALIDATION_ERROR');
      expectDomainCode(() => assertValidOfferAmount(100.5), 'VALIDATION_ERROR');
      expectDomainCode(() => assertValidOfferAmount(500, { minAmountInr: 1000 }), 'VALIDATION_ERROR');
      expectDomainCode(() => assertValidOfferAmount(MAX_OFFER_AMOUNT_INR + 1), 'VALIDATION_ERROR');
    });

    it('enforces counter turn-taking rules', () => {
      expect(() =>
        assertCounterTurnAllowed({
          actorId: 'seller',
          lastProposerId: 'buyer',
          buyerId: 'buyer',
          sellerId: 'seller',
        }),
      ).not.toThrow();
      expectDomainCode(
        () =>
          assertCounterTurnAllowed({
            actorId: 'intruder',
            lastProposerId: 'buyer',
            buyerId: 'buyer',
            sellerId: 'seller',
          }),
        'FORBIDDEN',
      );
      expectDomainCode(
        () =>
          assertCounterTurnAllowed({
            actorId: 'buyer',
            lastProposerId: 'buyer',
            buyerId: 'buyer',
            sellerId: 'seller',
          }),
        'INVALID_STATE_TRANSITION',
      );
    });

    it('sanitizes exchange notes and enforces max length', () => {
      expect(sanitizeExchangeNote(null)).toBeNull();
      expect(sanitizeExchangeNote(undefined)).toBeNull();
      expect(sanitizeExchangeNote('   \u0000\u0007  ')).toBeNull();
      expect(sanitizeExchangeNote('  <b>Swap</b>  with\tphone\u0000  ')).toBe('Swap with phone');
      expectDomainCode(
        () => sanitizeExchangeNote('a'.repeat(MAX_EXCHANGE_NOTE_LENGTH + 1)),
        'VALIDATION_ERROR',
      );
    });
  });

  describe('agentDigest', () => {
    it('produces deterministic canonical JSON and matching SHA-256 digests regardless of key order', () => {
      const a = { z: 1, a: { c: 3, b: [true, undefined, NOW], skip: undefined } };
      const b = { a: { b: [true, null, NOW.toISOString()], c: 3 }, z: 1 };
      expect(canonicalizeJson(a)).toBe(canonicalizeJson(b));
      const digestA = computePayloadDigest(a);
      const digestB = computePayloadDigest(b);
      expect(digestA).toMatch(/^[a-f0-9]{64}$/);
      expect(digestA).toBe(digestB);
      expect(() => assertPayloadDigestMatches(digestA, digestB)).not.toThrow();
    });

    it('raises CONFLICT DomainError on digest mismatch or empty/different-length digest', () => {
      const d1 = computePayloadDigest({ amount: 100 });
      const d2 = computePayloadDigest({ amount: 200 });
      expectDomainCode(() => assertPayloadDigestMatches(d1, d2), 'CONFLICT');
      expectDomainCode(() => assertPayloadDigestMatches(d1, 'short'), 'CONFLICT');
      expectDomainCode(() => assertPayloadDigestMatches('', ''), 'CONFLICT');
    });

    it('rejects non-finite numbers, invalid Dates, and unsupported types', () => {
      expectDomainCode(() => canonicalizeJson(Number.NaN), 'VALIDATION_ERROR');
      expectDomainCode(() => canonicalizeJson(Number.POSITIVE_INFINITY), 'VALIDATION_ERROR');
      expectDomainCode(() => canonicalizeJson(new Date('invalid')), 'VALIDATION_ERROR');
      expectDomainCode(() => canonicalizeJson(Symbol('x')), 'VALIDATION_ERROR');
      expect(canonicalizeJson(undefined)).toBe('null');
    });
  });

  describe('riskScoring', () => {
    it('computes hex pHash Hamming distance accurately and validates inputs', () => {
      expect(computePhashHammingDistance('ffff', 'ffff')).toBe(0);
      expect(computePhashHammingDistance('ffff', '0000')).toBe(16);
      expect(computePhashHammingDistance('f0f0', 'f1f0')).toBe(1);
      expectDomainCode(() => computePhashHammingDistance('ff', 'fff'), 'VALIDATION_ERROR');
      expectDomainCode(() => computePhashHammingDistance('zz', '00'), 'VALIDATION_ERROR');
    });

    it('scores composite signals and triggers auto-hold at >= 80', () => {
      expect(AUTO_HOLD_RISK_THRESHOLD).toBe(80);
      expect(deriveListingRiskLevel(10)).toBe('LOW');
      expect(deriveListingRiskLevel(45)).toBe('MEDIUM');
      expect(deriveListingRiskLevel(80)).toBe('HIGH');

      const clean = evaluateListingRiskScore({
        priceInr: 10000,
        categoryMedianPriceInr: 10000,
        relistCount: 0,
        crossSellerPhashDistances: [20],
        prohibitedKeywordHits: [],
      });
      expect(clean.score).toBe(0);
      expect(clean.riskLevel).toBe('LOW');
      expect(clean.shouldAutoHold).toBe(false);
      expect(clean.signals).toHaveLength(0);

      const dupeAndPriceAndRelist = evaluateListingRiskScore({
        priceInr: 2000,
        categoryMedianPriceInr: 10000,
        relistCount: 3,
        crossSellerPhashDistances: [6, 12],
      });
      expect(dupeAndPriceAndRelist.score).toBe(100);
      expect(dupeAndPriceAndRelist.riskLevel).toBe('HIGH');
      expect(dupeAndPriceAndRelist.shouldAutoHold).toBe(true);
      expect(dupeAndPriceAndRelist.signals.map((s) => s.type)).toEqual([
        'DUPLICATE_PHOTO',
        'PRICE_ANOMALY',
        'RELIST_SPAM',
      ]);

      const prohibited = evaluateListingRiskScore({
        priceInr: 5000,
        prohibitedKeywordHits: ['weapon'],
      });
      expect(prohibited.score).toBe(80);
      expect(prohibited.shouldAutoHold).toBe(true);
    });

    it('enforces MAX_PROMOTED_PER_PAGE = 2 cap helper', () => {
      expect(MAX_PROMOTED_PER_PAGE).toBe(2);
      expect(() => assertPromotedCountWithinCap(2)).not.toThrow();
      expectDomainCode(() => assertPromotedCountWithinCap(3), 'CONFLICT');

      const items = [
        { id: 'p1', promoted: true },
        { id: 'o1', promoted: false },
        { id: 'p2', promoted: true },
        { id: 'p3', promoted: true },
        { id: 'o2', promoted: false },
        { id: 'p4', promoted: true },
      ];
      const capped = capPromotedPerPage(items, (item) => item.promoted);
      expect(capped.map((i) => i.id)).toEqual(['p1', 'o1', 'p2', 'o2']);
      expect(capped.filter((i) => i.promoted)).toHaveLength(2);
    });
  });
});

describe('offerMachine', () => {
  function baseOffer(overrides: Partial<Parameters<typeof createOffer>[0]> = {}) {
    return createOffer(
      {
        id: 'off-1',
        listingId: 'lst-1',
        conversationId: 'conv-1',
        buyerId: 'buyer',
        sellerId: 'seller',
        listingStatus: 'ACTIVE',
        amountInr: 15000,
        exchangeNote: 'Can swap <b>old</b> bike',
        ...overrides,
      },
      userCtx('buyer'),
    );
  }

  it('creates PENDING offer with 48h expiry, sanitized note, and side effects', () => {
    const res = baseOffer();
    expect(res.state.status).toBe('PENDING');
    expect(res.state.exchangeNote).toBe('Can swap old bike');
    expect(res.state.expiresAt.getTime() - NOW.getTime()).toBe(48 * MS_PER_HOUR);
    expect(res.events[0]?.type).toBe('OfferSubmitted');
    expect(res.effects.some((e) => e.kind === 'ENQUEUE_OFFER_EXPIRE_JOB')).toBe(true);

    // No requestId branch
    const noReq = createOffer(
      {
        id: 'off-nr',
        listingId: 'lst-1',
        conversationId: 'conv-1',
        buyerId: 'buyer',
        sellerId: 'seller',
        listingStatus: 'RESERVED',
        amountInr: 15000,
      },
      userCtxNoReq('buyer'),
    );
    expect(noReq.state.exchangeNote).toBeNull();
    expect(transitionOffer(noReq.state, { type: 'DECLINE' }, userCtxNoReq('seller')).state.status).toBe('DECLINED');
    expect(transitionOffer(noReq.state, { type: 'WITHDRAW' }, userCtxNoReq('buyer')).state.status).toBe('WITHDRAWN');
    expect(transitionOffer(noReq.state, { type: 'ACCEPT' }, userCtxNoReq('seller')).state.status).toBe('ACCEPTED');
    expect(
      transitionOffer(
        noReq.state,
        { type: 'COUNTER', counterOfferId: 'off-nr-2', amountInr: 16000 },
        userCtxNoReq('seller'),
      ).state.status,
    ).toBe('COUNTERED');
    expect(
      transitionOffer(noReq.state, { type: 'EXPIRE' }, systemCtx(new Date(NOW.getTime() + 48 * MS_PER_HOUR), true)).state.status,
    ).toBe('EXPIRED');
    expect(
      transitionOffer(noReq.state, { type: 'EXPIRE' }, systemCtx(new Date(NOW.getTime() + 48 * MS_PER_HOUR), false)).state.status,
    ).toBe('EXPIRED');
  });

  it('blocks unauthorized creator, self-offer, and non-live listings', () => {
    expectDomainCode(() => baseOffer({ buyerId: 'other' }), 'FORBIDDEN');
    expectDomainCode(() => baseOffer({ sellerId: 'buyer' }), 'FORBIDDEN');
    expectDomainCode(() => baseOffer({ listingStatus: 'SOLD' }), 'OFFER_NOT_ALLOWED');
  });

  it('transitions PENDING -> ACCEPTED by seller, blocking self-accept and non-participants', () => {
    const { state } = baseOffer();
    expectDomainCode(() => transitionOffer(state, { type: 'ACCEPT' }, userCtx('buyer')), 'FORBIDDEN');
    expectDomainCode(() => transitionOffer(state, { type: 'ACCEPT' }, userCtx('stranger')), 'FORBIDDEN');

    const accepted = transitionOffer(state, { type: 'ACCEPT' }, userCtx('seller'));
    expect(accepted.state.status).toBe('ACCEPTED');
    expect(accepted.events[0]?.type).toBe('OfferAccepted');
    expect(accepted.effects.some((e) => e.kind === 'RESERVE_LISTING')).toBe(true);
    expect(accepted.effects.some((e) => e.kind === 'CANCEL_COMPETING_OFFERS')).toBe(true);

    expectDomainCode(
      () => transitionOffer(accepted.state, { type: 'DECLINE' }, userCtx('seller')),
      'INVALID_STATE_TRANSITION',
    );
  });

  it('transitions PENDING -> DECLINED and WITHDRAWN with proper actor guards', () => {
    const { state } = baseOffer();
    expectDomainCode(() => transitionOffer(state, { type: 'DECLINE' }, userCtx('buyer')), 'FORBIDDEN');
    const declined = transitionOffer(state, { type: 'DECLINE' }, userCtx('seller'));
    expect(declined.state.status).toBe('DECLINED');
    expect(declined.events[0]?.type).toBe('OfferDeclined');

    expectDomainCode(() => transitionOffer(state, { type: 'WITHDRAW' }, userCtx('seller')), 'FORBIDDEN');
    const withdrawn = transitionOffer(state, { type: 'WITHDRAW' }, userCtx('buyer'));
    expect(withdrawn.state.status).toBe('WITHDRAWN');
    expect(withdrawn.events[0]?.type).toBe('OfferWithdrawn');
  });

  it('enforces turn-taking on COUNTER and emits CREATE_COUNTER_OFFER effect', () => {
    const { state } = baseOffer();
    expectDomainCode(
      () =>
        transitionOffer(
          state,
          { type: 'COUNTER', counterOfferId: 'off-2', amountInr: 17000 },
          userCtx('buyer'),
        ),
      'INVALID_STATE_TRANSITION',
    );

    const countered = transitionOffer(
      state,
      { type: 'COUNTER', counterOfferId: 'off-2', amountInr: 17000, exchangeNote: '  firm  ' },
      userCtx('seller'),
    );
    expect(countered.state.status).toBe('COUNTERED');
    expect(countered.events[0]?.type).toBe('OfferCountered');
    const createEffect = countered.effects.find((e) => e.kind === 'CREATE_COUNTER_OFFER');
    expect(createEffect).toMatchObject({
      counterOfferId: 'off-2',
      proposerId: 'seller',
      amountInr: 17000,
      round: 2,
      exchangeNote: 'firm',
    });
  });

  it('enforces 48h expiry on ACCEPT and EXPIRE transitions', () => {
    const { state } = baseOffer();
    expectDomainCode(() => transitionOffer(state, { type: 'EXPIRE' }, systemCtx(NOW)), 'INVALID_STATE_TRANSITION');

    const after48h = new Date(NOW.getTime() + 48 * MS_PER_HOUR);
    expectDomainCode(
      () => transitionOffer(state, { type: 'ACCEPT' }, userCtx('seller', after48h)),
      'INVALID_STATE_TRANSITION',
    );

    const expired = transitionOffer(state, { type: 'EXPIRE' }, systemCtx(after48h));
    expect(expired.state.status).toBe('EXPIRED');
    expect(expired.events[0]?.type).toBe('OfferExpired');
  });
});

describe('agentActionMachine', () => {
  function baseAction() {
    return createAgentAction(
      {
        id: 'act-1',
        userId: 'user-1',
        kind: 'SEND_OFFER',
        payload: { listingId: 'lst-1', amountInr: 12000, note: 'hi' },
        editableFields: ['amountInr', 'note'],
      },
      userCtx('user-1'),
    );
  }

  it('creates PENDING action with 24h expiry and SHA-256 digest', () => {
    expect(AGENT_ACTION_EXPIRY_HOURS).toBe(24);
    const { state, events } = baseAction();
    expect(state.status).toBe('PENDING');
    expect(state.expiresAt.getTime() - NOW.getTime()).toBe(24 * MS_PER_HOUR);
    expect(state.payloadDigest).toBe(computePayloadDigest(state.payload));
    expect(events[0]?.type).toBe('AgentActionCreated');

    // No requestId / no editableFields / actorId branch
    const minimal = createAgentAction(
      { id: 'act-min', userId: 'user-1', kind: 'MARK_SOLD', payload: { listingId: 'l1' } },
      { now: NOW, actorId: 'user-1' },
    );
    expect(minimal.state.editableFields).toEqual([]);
    const minExec = transitionAgentAction(minimal.state, { type: 'BEGIN_EXECUTE' }, userCtxNoReq('user-1'));
    expect(minExec.state.status).toBe('EXECUTING');
    expect(transitionAgentAction(minExec.state, { type: 'COMPLETE' }, systemCtx(NOW, true)).state.status).toBe('EXECUTED');
    expect(transitionAgentAction(minExec.state, { type: 'FAIL', reason: '  ' }, systemCtx(NOW, true)).state.failureReason).toBe('EXECUTION_ERROR');
    expect(transitionAgentAction(minimal.state, { type: 'REJECT' }, userCtxNoReq('user-1')).state.status).toBe('REJECTED');
    expect(
      transitionAgentAction(minimal.state, { type: 'EXPIRE' }, systemCtx(new Date(NOW.getTime() + 24 * MS_PER_HOUR), true)).state.status,
    ).toBe('EXPIRED');
    const minBad = transitionAgentAction(
      { ...minimal.state, payloadDigest: '0'.repeat(64) },
      { type: 'BEGIN_EXECUTE' },
      userCtxNoReq('user-1'),
    );
    expect(minBad.state.status).toBe('FAILED');
  });

  it('recomputes payloadDigest on EDIT_FIELDS and rejects immutable fields', () => {
    const { state } = baseAction();
    expectDomainCode(
      () => transitionAgentAction(state, { type: 'EDIT_FIELDS', patch: { listingId: 'lst-2' } }, userCtx('user-1')),
      'VALIDATION_ERROR',
    );

    const edited = transitionAgentAction(
      state,
      { type: 'EDIT_FIELDS', patch: { amountInr: 13000 } },
      userCtx('user-1'),
    );
    expect(edited.state.payloadDigest).not.toBe(state.payloadDigest);
    expect(edited.state.payloadDigest).toBe(computePayloadDigest(edited.state.payload));
  });

  it('transitions PENDING -> FAILED with rejection on SHA-256 digest mismatch', () => {
    const { state } = baseAction();
    const tampered = { ...state, payloadDigest: '0'.repeat(64) };
    const failed = transitionAgentAction(tampered, { type: 'BEGIN_EXECUTE' }, userCtx('user-1'));
    expect(failed.state.status).toBe('FAILED');
    expect(failed.state.failureReason).toBe('PAYLOAD_DIGEST_MISMATCH');
    expect(failed.events[0]?.type).toBe('AgentActionFailed');
    expect(failed.rejection?.code).toBe('CONFLICT');

    const badExpected = transitionAgentAction(
      state,
      { type: 'BEGIN_EXECUTE', expectedDigest: 'f'.repeat(64) },
      userCtx('user-1'),
    );
    expect(badExpected.state.status).toBe('FAILED');
    expect(badExpected.rejection?.code).toBe('CONFLICT');
  });

  it('executes happy path PENDING -> EXECUTING -> EXECUTED and supports FAIL/REJECT/EXPIRE', () => {
    const { state } = baseAction();
    expectDomainCode(() => transitionAgentAction(state, { type: 'BEGIN_EXECUTE' }, userCtx('other')), 'FORBIDDEN');

    const executing = transitionAgentAction(state, { type: 'BEGIN_EXECUTE' }, userCtx('user-1'));
    expect(executing.state.status).toBe('EXECUTING');
    expect(executing.events[0]?.type).toBe('AgentActionApproved');

    const executed = transitionAgentAction(executing.state, { type: 'COMPLETE' }, systemCtx());
    expect(executed.state.status).toBe('EXECUTED');
    expect(executed.events[0]?.type).toBe('AgentActionExecuted');

    const failed = transitionAgentAction(executing.state, { type: 'FAIL', reason: 'timeout' }, systemCtx());
    expect(failed.state.status).toBe('FAILED');
    expect(failed.state.failureReason).toBe('timeout');

    const rejected = transitionAgentAction(state, { type: 'REJECT' }, userCtx('user-1'));
    expect(rejected.state.status).toBe('REJECTED');

    expectDomainCode(() => transitionAgentAction(state, { type: 'EXPIRE' }, systemCtx(NOW)), 'INVALID_STATE_TRANSITION');
    const after24h = new Date(NOW.getTime() + 24 * MS_PER_HOUR);
    expectDomainCode(
      () => transitionAgentAction(state, { type: 'EDIT_FIELDS', patch: { amountInr: 1 } }, userCtx('user-1', after24h)),
      'INVALID_STATE_TRANSITION',
    );
    expectDomainCode(
      () => transitionAgentAction(state, { type: 'BEGIN_EXECUTE' }, userCtx('user-1', after24h)),
      'INVALID_STATE_TRANSITION',
    );
    const expired = transitionAgentAction(state, { type: 'EXPIRE' }, systemCtx(after24h));
    expect(expired.state.status).toBe('EXPIRED');

    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'COMPLETE' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'FAIL', reason: 'x' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'REJECT' }, userCtx('user-1')), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'EXPIRE' }, systemCtx(after24h)), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'EDIT_FIELDS', patch: {} }, userCtx('user-1')), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAgentAction(executed.state, { type: 'BEGIN_EXECUTE' }, userCtx('user-1')), 'INVALID_STATE_TRANSITION');
  });
});

describe('boostMachine', () => {
  it('supports BOOST_3D / BOOST_7D / TOP_7D / REFERRAL_5D durations and idempotent activation', () => {
    expect(BOOST_PLAN_DURATIONS_DAYS).toEqual({
      BOOST_3D: 3,
      BOOST_7D: 7,
      TOP_7D: 7,
      REFERRAL_5D: 5,
    });

    const created3d = createBoostOrder(
      { id: 'b1', listingId: 'l1', userId: 'u1', listingStatus: 'ACTIVE', plan: 'BOOST_3D', priceInr: 99 },
      userCtx('u1'),
    );
    expect(created3d.state.status).toBe('PENDING_PAYMENT');

    const activated = transitionBoost(
      created3d.state,
      { type: 'ACTIVATE', paymentEventId: 'evt-1', currentPromotedCountOnPage: 1 },
      systemCtx(),
    );
    expect(activated.state.status).toBe('ACTIVE');
    expect(activated.state.expiresAt!.getTime() - NOW.getTime()).toBe(3 * MS_PER_DAY);
    expect(activated.events[0]?.type).toBe('BoostActivated');

    // Duplicate webhook event is strictly idempotent.
    const dup = transitionBoost(activated.state, { type: 'ACTIVATE', paymentEventId: 'evt-1' }, systemCtx());
    expect(dup.state).toEqual(activated.state);
    expect(dup.events).toHaveLength(0);
    expect(dup.effects).toHaveLength(0);

    // Different webhook event on ACTIVE throws CONFLICT.
    expectDomainCode(
      () => transitionBoost(activated.state, { type: 'ACTIVATE', paymentEventId: 'evt-other' }, systemCtx()),
      'CONFLICT',
    );
  });

  it('enforces <= 2 promoted/page cap and handles FAILED, EXPIRED, TERMINATED', () => {
    expectDomainCode(
      () =>
        createBoostOrder(
          { id: 'b0', listingId: 'l1', userId: 'u1', listingStatus: 'DRAFT', plan: 'TOP_7D', priceInr: 199 },
          userCtx('u1'),
        ),
      'INVALID_STATE_TRANSITION',
    );
    expectDomainCode(
      () =>
        createBoostOrder(
          { id: 'b0', listingId: 'l1', userId: 'u1', listingStatus: 'ACTIVE', plan: 'TOP_7D', priceInr: 0 },
          userCtx('u1'),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainCode(
      () =>
        createBoostOrder(
          { id: 'b0', listingId: 'l1', userId: 'u2', listingStatus: 'ACTIVE', plan: 'TOP_7D', priceInr: 199 },
          userCtx('u1'),
        ),
      'FORBIDDEN',
    );

    const { state } = createBoostOrder(
      { id: 'b2', listingId: 'l2', userId: 'u1', listingStatus: 'ACTIVE', plan: 'TOP_7D', priceInr: 199 },
      userCtx('u1'),
    );

    expectDomainCode(
      () => transitionBoost(state, { type: 'ACTIVATE', paymentEventId: 'evt-2', currentPromotedCountOnPage: 2 }, systemCtx()),
      'CONFLICT',
    );

    const failed = transitionBoost(state, { type: 'FAIL_PAYMENT', reason: 'declined' }, systemCtx());
    expect(failed.state.status).toBe('FAILED');
    expectDomainCode(() => transitionBoost(failed.state, { type: 'ACTIVATE', paymentEventId: 'evt-x' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionBoost(failed.state, { type: 'FAIL_PAYMENT' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionBoost(failed.state, { type: 'EXPIRE' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionBoost(failed.state, { type: 'TERMINATE', reason: 'x' }, systemCtx()), 'INVALID_STATE_TRANSITION');

    const pendingExpired = transitionBoost(state, { type: 'EXPIRE' }, systemCtx());
    expect(pendingExpired.state.status).toBe('EXPIRED');
    expect(pendingExpired.effects).toHaveLength(0);

    const active = transitionBoost(state, { type: 'ACTIVATE', paymentEventId: 'evt-ok' }, systemCtx()).state;
    expectDomainCode(() => transitionBoost(active, { type: 'EXPIRE' }, systemCtx(NOW)), 'INVALID_STATE_TRANSITION');
    const expired = transitionBoost(active, { type: 'EXPIRE' }, systemCtx(new Date(NOW.getTime() + 7 * MS_PER_DAY)));
    expect(expired.state.status).toBe('EXPIRED');
    expect(expired.effects[0]?.kind).toBe('CLEAR_LISTING_BOOST');

    const terminated = transitionBoost(active, { type: 'TERMINATE', reason: 'LISTING_SOLD', refund: true }, systemCtx());
    expect(terminated.state.status).toBe('TERMINATED');
    expect(terminated.events[0]?.type).toBe('BoostRefunded');
    expect(terminated.effects.some((e) => e.kind === 'ISSUE_BOOST_REFUND')).toBe(true);

    const terminatedNoRefund = transitionBoost(active, { type: 'TERMINATE', reason: 'MOD_REMOVED' }, systemCtx());
    expect(terminatedNoRefund.events).toHaveLength(0);

    // requestId and default FAIL_PAYMENT reason branches
    const withReq = transitionBoost(state, { type: 'ACTIVATE', paymentEventId: 'evt-req' }, systemCtx(NOW, true));
    expect(withReq.events[0]?.requestId).toBe('req-sys');
    expect(transitionBoost(withReq.state, { type: 'EXPIRE' }, systemCtx(new Date(NOW.getTime() + 7 * MS_PER_DAY), true)).events[0]?.requestId).toBe('req-sys');
    expect(transitionBoost(withReq.state, { type: 'TERMINATE', reason: 'r', refund: true }, systemCtx(NOW, true)).events[0]?.requestId).toBe('req-sys');
    expect(transitionBoost(state, { type: 'FAIL_PAYMENT' }, systemCtx()).state.terminationReason).toBe('PAYMENT_FAILED');
  });
});

describe('aiDraftMachine', () => {
  const validSuggestion = {
    titleEn: 'iPhone 14 128GB',
    titleMl: 'ഐഫോൺ 14 128GB',
    descriptionEn: 'Mint condition with box',
    descriptionMl: 'ബോക്സോടെ മികച്ച അവസ്ഥയിൽ',
    categoryKey: 'electronics.phones',
  };

  it('transitions QUEUED -> PROCESSING -> COMPLETED -> APPLIED with bilingual validation', () => {
    expect(AI_DRAFT_MAX_RETRIES).toBe(3);
    expectDomainCode(
      () => createAiDraft({ id: 'ai-0', userId: 'u2' }, userCtx('u1')),
      'FORBIDDEN',
    );
    const queued = createAiDraft({ id: 'ai-1', userId: 'u1' }, userCtx('u1'));
    expect(queued.state.status).toBe('QUEUED');
    expect(queued.events[0]?.type).toBe('AiDraftQueued');

    const processing = transitionAiDraft(queued.state, { type: 'START_PROCESSING' }, systemCtx());
    expect(processing.state.status).toBe('PROCESSING');
    expect(processing.state.attempts).toBe(1);

    expectDomainCode(
      () =>
        transitionAiDraft(
          processing.state,
          { type: 'COMPLETE', suggestion: { ...validSuggestion, titleMl: '  ', descriptionEn: '' } },
          systemCtx(),
        ),
      'VALIDATION_ERROR',
    );

    const completed = transitionAiDraft(
      processing.state,
      { type: 'COMPLETE', suggestion: validSuggestion },
      systemCtx(),
    );
    expect(completed.state.status).toBe('COMPLETED');
    expect(completed.events[0]?.type).toBe('AiDraftReady');

    expectDomainCode(
      () => transitionAiDraft(completed.state, { type: 'APPLY', listingId: 'l1' }, userCtx('u2')),
      'FORBIDDEN',
    );
    const applied = transitionAiDraft(
      completed.state,
      { type: 'APPLY', listingId: 'l1' },
      userCtx('u1'),
    );
    expect(applied.state.status).toBe('APPLIED');
    expect(applied.state.listingId).toBe('l1');
    expect(applied.events[0]?.type).toBe('AiDraftApplied');

    expectDomainCode(() => transitionAiDraft(applied.state, { type: 'START_PROCESSING' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAiDraft(applied.state, { type: 'COMPLETE', suggestion: validSuggestion }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAiDraft(applied.state, { type: 'FAIL', reason: 'x' }, systemCtx()), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => transitionAiDraft(applied.state, { type: 'APPLY', listingId: 'l2' }, userCtx('u1')), 'INVALID_STATE_TRANSITION');
  });

  it('enforces retry cap on FAILED drafts', () => {
    let draft = createAiDraft({ id: 'ai-r', userId: 'u1', maxRetries: 2 }, userCtx('u1')).state;
    draft = transitionAiDraft(draft, { type: 'START_PROCESSING' }, systemCtx()).state;
    draft = transitionAiDraft(draft, { type: 'FAIL', reason: 'err1' }, systemCtx()).state;
    expect(draft.status).toBe('FAILED');
    draft = transitionAiDraft(draft, { type: 'START_PROCESSING' }, systemCtx()).state;
    draft = transitionAiDraft(draft, { type: 'FAIL', reason: '' }, systemCtx()).state;
    expect(draft.failureReason).toBe('AI_PROCESSING_ERROR');
    expectDomainCode(() => transitionAiDraft(draft, { type: 'START_PROCESSING' }, systemCtx()), 'QUOTA_EXCEEDED');

    // No requestId / no categoryKey branches
    const qNoReq = createAiDraft({ id: 'ai-nr', userId: 'u1' }, userCtxNoReq('u1'));
    const pNoReq = transitionAiDraft(qNoReq.state, { type: 'START_PROCESSING' }, systemCtx());
    const cNoReq = transitionAiDraft(
      pNoReq.state,
      {
        type: 'COMPLETE',
        suggestion: { titleEn: 'a', titleMl: 'b', descriptionEn: 'c', descriptionMl: 'd' },
      },
      systemCtx(NOW, true),
    );
    expect(cNoReq.state.suggestion?.categoryKey).toBeUndefined();
    expect(transitionAiDraft(cNoReq.state, { type: 'APPLY', listingId: 'l9' }, userCtxNoReq('u1')).state.status).toBe('APPLIED');
  });
});

describe('questionMachine', () => {
  function baseQuestion(overrides: Partial<Parameters<typeof askQuestion>[0]> = {}) {
    return askQuestion(
      {
        id: 'q-1',
        listingId: 'l-1',
        listingSellerId: 'seller',
        listingStatus: 'ACTIVE',
        askerId: 'buyer',
        body: 'Is warranty still valid?',
        ...overrides,
      },
      userCtx('buyer'),
    );
  }

  it('asks OPEN question and validates actor, self-question, status, and text bounds', () => {
    expectDomainCode(() => baseQuestion({ askerId: 'other' }), 'FORBIDDEN');
    expectDomainCode(() => baseQuestion({ listingSellerId: 'buyer' }), 'FORBIDDEN');
    expectDomainCode(() => baseQuestion({ listingStatus: 'SOLD' }), 'INVALID_STATE_TRANSITION');
    expectDomainCode(() => baseQuestion({ body: '   ' }), 'VALIDATION_ERROR');
    expectDomainCode(() => baseQuestion({ body: 'x'.repeat(MAX_QUESTION_LENGTH + 1) }), 'VALIDATION_ERROR');

    const res = baseQuestion();
    expect(res.state.status).toBe('OPEN');
    expect(res.events[0]?.type).toBe('QuestionAsked');
  });

  it('transitions OPEN -> ANSWERED (owner only) and validates answer bounds', () => {
    const { state } = baseQuestion();
    expectDomainCode(() => transitionQuestion(state, { type: 'ANSWER', answer: 'Yes' }, userCtx('buyer')), 'FORBIDDEN');
    expectDomainCode(() => transitionQuestion(state, { type: 'ANSWER', answer: '' }, userCtx('seller')), 'VALIDATION_ERROR');
    expectDomainCode(
      () => transitionQuestion(state, { type: 'ANSWER', answer: 'a'.repeat(MAX_ANSWER_LENGTH + 1) }, userCtx('seller')),
      'VALIDATION_ERROR',
    );

    const answered = transitionQuestion(state, { type: 'ANSWER', answer: 'Yes, 6 months left.' }, userCtx('seller'));
    expect(answered.state.status).toBe('ANSWERED');
    expect(answered.events[0]?.type).toBe('QuestionAnswered');
    expectDomainCode(() => transitionQuestion(answered.state, { type: 'HIDE' }, userCtx('seller')), 'INVALID_STATE_TRANSITION');
  });

  it('transitions OPEN -> HIDDEN by owner or moderator/admin only', () => {
    const { state } = baseQuestion();
    expectDomainCode(() => transitionQuestion(state, { type: 'HIDE' }, userCtx('stranger')), 'FORBIDDEN');
    const hiddenByMod = transitionQuestion(
      state,
      { type: 'HIDE', reason: 'spam' },
      userCtx('mod-1', NOW, { role: 'MODERATOR', kind: 'MODERATOR' }),
    );
    expect(hiddenByMod.state.status).toBe('HIDDEN');
    expect(hiddenByMod.state.hiddenReason).toBe('spam');

    // Owner hide with default reason + no requestId branches
    const qNoReq = askQuestion(
      { id: 'q-nr', listingId: 'l-1', listingSellerId: 'seller', listingStatus: 'RESERVED', askerId: 'buyer', body: 'Still available?' },
      userCtxNoReq('buyer'),
    );
    expect(transitionQuestion(qNoReq.state, { type: 'ANSWER', answer: 'Yes' }, userCtxNoReq('seller')).state.status).toBe('ANSWERED');
    expect(transitionQuestion(qNoReq.state, { type: 'HIDE' }, userCtxNoReq('seller')).state.hiddenReason).toBe('HIDDEN_BY_OWNER_OR_MOD');
  });
});
