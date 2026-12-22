import { describe, expect, it } from 'vitest';
import type { DealReviewTag, DealStage } from '@sellox/contracts';
import {
  APPEAL_WINDOW_DAYS,
  AppealService,
  DomainError,
  MAX_APPEAL_EVIDENCE_MEDIA_IDS,
  MAX_REVIEW_COMMENT_LENGTH,
  REVIEW_EDIT_WINDOW_HOURS,
  REVIEW_SUBMIT_WINDOW_DAYS,
  VisitService,
  assertFourEyesReviewer,
  assertFutureVisitWindow,
  assertNotSelfReview,
  assertPostDealReviewEligible,
  assertReviewEditWindowOpen,
  assertValidReviewRating,
  assertValidReviewTags,
  assertWithinReviewSubmitWindow,
  createModerationAppeal,
  decideModerationAppeal,
  evaluateMcpClientApprovalRule,
  fromContractAppealStatus,
  isDomainError,
  isLowRiskAgentActionKind,
  isOpenVisitStatus,
  isWithinReviewEditWindow,
  isWithinReviewSubmitWindow,
  proposeVisit,
  sanitizeReviewComment,
  submitReview,
  toContractAppealStatus,
  transitionAppeal,
  transitionReview,
  transitionVisit,
  type AppealRepository,
  type AppealSnapshot,
  type AppealTx,
  type ContestedModerationActionContext,
  type MachineContext,
  type SafeMeetSpotContext,
  type VisitConversationContext,
  type VisitListingContext,
  type VisitRepository,
  type VisitSnapshot,
  type VisitTx,
} from '../index.js';

const NOW = new Date('2026-06-15T10:00:00.000Z');
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

const BUYER_ID = '11111111-1111-4111-8111-111111111111';
const SELLER_ID = '22222222-2222-4222-8222-222222222222';
const OUTSIDER_ID = '33333333-3333-4333-8333-333333333333';
const MOD_A_ID = '44444444-4444-4444-8444-444444444444';
const MOD_B_ID = '55555555-5555-4555-8555-555555555555';
const ADMIN_ID = '66666666-6666-4666-8666-666666666666';
const LISTING_ID = '77777777-7777-4777-8777-777777777777';
const CONV_ID = '88888888-8888-4888-8888-888888888888';
const SPOT_ID = '99999999-9999-4999-8999-999999999999';

function userCtx(
  userId: string,
  now: Date = NOW,
  userStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED' = 'ACTIVE',
): MachineContext {
  return {
    now,
    actorId: userId,
    requestId: 'req-p3-test',
    actor: {
      kind: 'USER',
      userId,
      role: 'USER',
      userStatus,
      phoneVerified: true,
    },
  };
}

function modCtx(moderatorId: string, now: Date = NOW): MachineContext {
  return {
    now,
    actorId: moderatorId,
    requestId: 'req-p3-mod',
    actor: {
      kind: 'MODERATOR',
      userId: moderatorId,
      role: 'MODERATOR',
      userStatus: 'ACTIVE',
    },
  };
}

function adminCtx(adminId: string = ADMIN_ID, now: Date = NOW): MachineContext {
  return {
    now,
    actorId: adminId,
    requestId: 'req-p3-admin',
    actor: {
      kind: 'ADMIN',
      userId: adminId,
      role: 'ADMIN',
      userStatus: 'ACTIVE',
    },
  };
}

function workerCtx(now: Date = NOW): MachineContext {
  return {
    now,
    actor: {
      kind: 'SYSTEM_WORKER',
    },
  };
}

function expectDomainErr(
  fn: () => unknown,
  expectedCode: DomainError['code'],
  expectedHttpStatus?: number,
): DomainError {
  try {
    fn();
  } catch (err) {
    expect(isDomainError(err)).toBe(true);
    const domainErr = err as DomainError;
    expect(domainErr.code).toBe(expectedCode);
    if (expectedHttpStatus !== undefined) {
      expect(domainErr.httpStatus).toBe(expectedHttpStatus);
    }
    return domainErr;
  }
  throw new Error(`Expected DomainError(${expectedCode}) to be thrown`);
}

async function expectDomainErrAsync(
  fn: () => Promise<unknown>,
  expectedCode: DomainError['code'],
  expectedHttpStatus?: number,
): Promise<DomainError> {
  try {
    await fn();
  } catch (err) {
    expect(isDomainError(err)).toBe(true);
    const domainErr = err as DomainError;
    expect(domainErr.code).toBe(expectedCode);
    if (expectedHttpStatus !== undefined) {
      expect(domainErr.httpStatus).toBe(expectedHttpStatus);
    }
    return domainErr;
  }
  throw new Error(`Expected async DomainError(${expectedCode}) to be thrown`);
}

// ============================================================================
// 1. reviewGuards & Per-Client MCP Approval Policy Evaluator
// ============================================================================

describe('P3-DOM-01 — reviewGuards & evaluateMcpClientApprovalRule', () => {
  it('enforces post-deal review eligibility (COMPLETED / SOLD, participants, non-self, 14d window, 1/conversation)', () => {
    const completedAt = new Date(NOW.getTime() - 2 * MS_PER_DAY);

    // Valid on COMPLETED stage
    expect(() =>
      assertPostDealReviewEligible({
        conversationDealStage: 'COMPLETED',
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: BUYER_ID,
        revieweeId: SELLER_ID,
        dealCompletedAt: completedAt,
        now: NOW,
      }),
    ).not.toThrow();

    // Valid on SOLD stage & exact 14d boundary
    const exact14dAgo = new Date(
      NOW.getTime() - REVIEW_SUBMIT_WINDOW_DAYS * MS_PER_DAY,
    );
    expect(isWithinReviewSubmitWindow(exact14dAgo, NOW)).toBe(true);
    expect(() =>
      assertPostDealReviewEligible({
        conversationDealStage: 'SOLD',
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: SELLER_ID,
        revieweeId: BUYER_ID,
        dealCompletedAt: exact14dAgo,
        now: NOW,
      }),
    ).not.toThrow();

    // Valid when listingStatus is SOLD even if dealStage is AGREED
    expect(() =>
      assertPostDealReviewEligible({
        conversationDealStage: 'AGREED',
        listingStatus: 'SOLD',
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: BUYER_ID,
        revieweeId: SELLER_ID,
        dealCompletedAt: completedAt,
        now: NOW,
      }),
    ).not.toThrow();

    // Self-review blocked (403 FORBIDDEN)
    expectDomainErr(
      () => assertNotSelfReview(BUYER_ID, BUYER_ID),
      'FORBIDDEN',
      403,
    );

    // Non-participant reviewer blocked (403 FORBIDDEN)
    expectDomainErr(
      () =>
        assertPostDealReviewEligible({
          conversationDealStage: 'COMPLETED',
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          reviewerId: OUTSIDER_ID,
          revieweeId: SELLER_ID,
          dealCompletedAt: completedAt,
          now: NOW,
        }),
      'FORBIDDEN',
      403,
    );

    // Counterparty mismatch blocked (400 VALIDATION_ERROR)
    expectDomainErr(
      () =>
        assertPostDealReviewEligible({
          conversationDealStage: 'COMPLETED',
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          reviewerId: BUYER_ID,
          revieweeId: OUTSIDER_ID,
          dealCompletedAt: completedAt,
          now: NOW,
        }),
      'VALIDATION_ERROR',
      400,
    );

    // Non-completed deal stage blocked
    expectDomainErr(
      () =>
        assertPostDealReviewEligible({
          conversationDealStage: 'NEGOTIATING',
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          reviewerId: BUYER_ID,
          revieweeId: SELLER_ID,
          dealCompletedAt: completedAt,
          now: NOW,
        }),
      'INVALID_STATE_TRANSITION',
    );

    // Duplicate review for (conversationId, reviewerId) blocked (409 CONFLICT)
    expectDomainErr(
      () =>
        assertPostDealReviewEligible({
          conversationDealStage: 'COMPLETED',
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          reviewerId: BUYER_ID,
          revieweeId: SELLER_ID,
          dealCompletedAt: completedAt,
          now: NOW,
          hasExistingReviewByReviewer: true,
        }),
      'CONFLICT',
      409,
    );

    // > 14d submission window expired
    const over14dAgo = new Date(
      NOW.getTime() - REVIEW_SUBMIT_WINDOW_DAYS * MS_PER_DAY - 1,
    );
    expect(isWithinReviewSubmitWindow(over14dAgo, NOW)).toBe(false);
    expectDomainErr(
      () => assertWithinReviewSubmitWindow(over14dAgo, NOW),
      'INVALID_STATE_TRANSITION',
    );

    // Clock before dealCompletedAt
    expectDomainErr(
      () =>
        assertWithinReviewSubmitWindow(
          new Date(NOW.getTime() + MS_PER_MINUTE),
          NOW,
        ),
      'VALIDATION_ERROR',
    );
  });

  it('validates 1..5 stars, 48h single-edit window, tags, and comment bounds', () => {
    for (const stars of [1, 2, 3, 4, 5]) {
      expect(() => assertValidReviewRating(stars)).not.toThrow();
    }
    for (const bad of [0, 6, -1, 3.5, Number.NaN]) {
      expectDomainErr(() => assertValidReviewRating(bad), 'VALIDATION_ERROR');
    }

    expect(assertValidReviewTags(['PUNCTUAL', 'POLITE'])).toEqual([
      'PUNCTUAL',
      'POLITE',
    ]);
    expectDomainErr(
      () => assertValidReviewTags(['PUNCTUAL', 'PUNCTUAL']),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        assertValidReviewTags([
          'PUNCTUAL',
          'FAIR_PRICE',
          'ITEM_AS_DESCRIBED',
          'RESPONSIVE',
          'POLITE',
          'PUNCTUAL',
        ]),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () => assertValidReviewTags(['UNKNOWN_TAG' as DealReviewTag]),
      'VALIDATION_ERROR',
    );

    expect(sanitizeReviewComment(undefined)).toBeNull();
    expect(sanitizeReviewComment(null)).toBeNull();
    expect(sanitizeReviewComment('   ')).toBeNull();
    expect(sanitizeReviewComment('  Great seller!  ')).toBe('Great seller!');
    expectDomainErr(
      () => sanitizeReviewComment('x'.repeat(MAX_REVIEW_COMMENT_LENGTH + 1)),
      'VALIDATION_ERROR',
    );

    // 48h edit window bounds
    const exact48hLater = new Date(
      NOW.getTime() + REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR,
    );
    expect(isWithinReviewEditWindow(NOW, exact48hLater)).toBe(true);
    expect(() =>
      assertReviewEditWindowOpen({
        createdAt: NOW,
        now: exact48hLater,
        editCount: 0,
      }),
    ).not.toThrow();

    const over48hLater = new Date(
      NOW.getTime() + REVIEW_EDIT_WINDOW_HOURS * MS_PER_HOUR + 1,
    );
    expect(isWithinReviewEditWindow(NOW, over48hLater)).toBe(false);
    expectDomainErr(
      () =>
        assertReviewEditWindowOpen({
          createdAt: NOW,
          now: over48hLater,
          editCount: 0,
        }),
      'INVALID_STATE_TRANSITION',
    );

    expectDomainErr(
      () =>
        assertReviewEditWindowOpen({
          createdAt: NOW,
          now: new Date(NOW.getTime() - 1000),
          editCount: 0,
        }),
      'VALIDATION_ERROR',
    );

    expectDomainErr(
      () =>
        assertReviewEditWindowOpen({
          createdAt: NOW,
          now: NOW,
          editCount: 1,
        }),
      'INVALID_STATE_TRANSITION',
    );

    expectDomainErr(
      () =>
        assertReviewEditWindowOpen({
          createdAt: NOW,
          now: NOW,
          editCount: 0,
          isHidden: true,
        }),
      'INVALID_STATE_TRANSITION',
    );
  });

  it('evaluates per-client MCP approval policies (NEVER_ALLOW, ALLOW_LOW_RISK, ALWAYS_ASK & kindOverrides)', () => {
    expect(isLowRiskAgentActionKind('RENEW_LISTING')).toBe(true);
    expect(isLowRiskAgentActionKind('ASK_QUESTION')).toBe(true);
    expect(isLowRiskAgentActionKind('PUBLISH_LISTING')).toBe(false);
    expect(isLowRiskAgentActionKind('SEND_OFFER')).toBe(false);

    // NEVER_ALLOW rejects immediately with DomainError.forbidden without creating AgentAction
    const err1 = expectDomainErr(
      () => evaluateMcpClientApprovalRule('NEVER_ALLOW', 'RENEW_LISTING'),
      'FORBIDDEN',
      403,
    );
    expect(err1.messageKey).toBe('errors.mcp_client_never_allow');

    expectDomainErr(
      () =>
        evaluateMcpClientApprovalRule({
          clientId: 'claude-desktop',
          defaultRule: 'NEVER_ALLOW',
          actionKind: 'PUBLISH_LISTING',
        }),
      'FORBIDDEN',
      403,
    );

    // ALLOW_LOW_RISK allows low-risk tools directly and requires HITL for high-risk public writes
    const lowRiskEval = evaluateMcpClientApprovalRule(
      'ALLOW_LOW_RISK',
      'RENEW_LISTING',
    );
    expect(lowRiskEval).toEqual({
      decision: 'EXECUTE_DIRECTLY',
      effectiveRule: 'ALLOW_LOW_RISK',
      isLowRisk: true,
      requiresHitlApproval: false,
      shouldCreateAgentAction: false,
    });

    const highRiskEval = evaluateMcpClientApprovalRule({
      defaultRule: 'ALLOW_LOW_RISK',
      actionKind: 'PUBLISH_LISTING',
    });
    expect(highRiskEval).toEqual({
      decision: 'REQUIRE_HITL_APPROVAL',
      effectiveRule: 'ALLOW_LOW_RISK',
      isLowRisk: false,
      requiresHitlApproval: true,
      shouldCreateAgentAction: true,
    });

    // ALWAYS_ASK requires HITL AgentAction for all writes (even low-risk)
    const alwaysAskLow = evaluateMcpClientApprovalRule(
      'ALWAYS_ASK',
      'ASK_QUESTION',
    );
    expect(alwaysAskLow).toEqual({
      decision: 'REQUIRE_HITL_APPROVAL',
      effectiveRule: 'ALWAYS_ASK',
      isLowRisk: true,
      requiresHitlApproval: true,
      shouldCreateAgentAction: true,
    });

    // kindOverrides precedence + default ALWAYS_ASK fallback
    const defaultFallback = evaluateMcpClientApprovalRule({
      actionKind: 'SEND_MESSAGE',
    });
    expect(defaultFallback.effectiveRule).toBe('ALWAYS_ASK');
    expect(defaultFallback.shouldCreateAgentAction).toBe(true);

    expectDomainErr(
      () =>
        evaluateMcpClientApprovalRule({
          clientId: 'cursor-agent',
          defaultRule: 'ALLOW_LOW_RISK',
          kindOverrides: { SEND_OFFER: 'NEVER_ALLOW' },
          actionKind: 'SEND_OFFER',
        }),
      'FORBIDDEN',
      403,
    );
  });
});

// ============================================================================
// 2. visitMachine — Turn-Taking, Future Window & exactLocationRevealed Privacy
// ============================================================================

describe('P3-DOM-01 — visitMachine', () => {
  const future4h = new Date(NOW.getTime() + 4 * MS_PER_HOUR);
  const future8h = new Date(NOW.getTime() + 8 * MS_PER_HOUR);
  const exactHomePin = { lat: 9.9816, lng: 76.2999 };

  it('enforces turn-taking and exactLocationRevealed privacy transitions across PROPOSED -> CONFIRMED -> RESCHEDULED -> CONFIRMED -> COMPLETED/CANCELLED', () => {
    // 1. Buyer proposes visit -> PROPOSED, exactLocationRevealed MUST be false
    const proposed = proposeVisit(
      {
        id: 'visit-1',
        conversationId: CONV_ID,
        listingId: LISTING_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        proposerId: BUYER_ID,
        scheduledAt: future4h,
        safeMeetSpotId: SPOT_ID,
        exactListingPoint: exactHomePin,
        notes: '  Meet near gate 2  ',
      },
      userCtx(BUYER_ID),
    );

    expect(proposed.state.status).toBe('PROPOSED');
    expect(isOpenVisitStatus(proposed.state.status)).toBe(true);
    expect(proposed.state.exactLocationRevealed).toBe(false);
    expect(proposed.state.revealedPoint).toBeNull();
    expect(proposed.state.notes).toBe('Meet near gate 2');
    expect(proposed.events[0]?.type).toBe('VisitProposed');

    // Proposer (buyer) CANNOT self-confirm
    expectDomainErr(
      () => transitionVisit(proposed.state, { type: 'CONFIRM' }, userCtx(BUYER_ID)),
      'FORBIDDEN',
      403,
    );

    // Non-participant CANNOT confirm
    expectDomainErr(
      () =>
        transitionVisit(proposed.state, { type: 'CONFIRM' }, userCtx(OUTSIDER_ID)),
      'FORBIDDEN',
      403,
    );

    // Cannot confirm if scheduledAt has already passed
    expectDomainErr(
      () =>
        transitionVisit(
          proposed.state,
          { type: 'CONFIRM' },
          userCtx(SELLER_ID, new Date(future4h.getTime() + 1000)),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // 2. Counterparty (seller) confirms -> CONFIRMED, exactLocationRevealed becomes true!
    const confirmed = transitionVisit(
      proposed.state,
      { type: 'CONFIRM', note: 'Confirmed, sharing exact building gate' },
      userCtx(SELLER_ID),
    );
    expect(confirmed.state.status).toBe('CONFIRMED');
    expect(confirmed.state.exactLocationRevealed).toBe(true);
    expect(confirmed.state.revealedPoint).toEqual(exactHomePin);
    expect(confirmed.state.confirmedAt).toEqual(NOW);
    expect(confirmed.events.map((e) => e.type)).toEqual([
      'VisitConfirmed',
      'DealLocationRevealed',
    ]);
    expect(
      confirmed.effects.some((e) => e.kind === 'SCHEDULE_VISIT_REMINDER'),
    ).toBe(true);

    // Cannot confirm an already CONFIRMED visit
    expectDomainErr(
      () => transitionVisit(confirmed.state, { type: 'CONFIRM' }, userCtx(BUYER_ID)),
      'INVALID_STATE_TRANSITION',
    );

    // 3. Seller reschedules -> RESCHEDULED, exactLocationRevealed resets to false & turn transfers to buyer!
    const rescheduled = transitionVisit(
      confirmed.state,
      {
        type: 'RESCHEDULE',
        scheduledAt: future8h,
        customLocation: {
          label: 'Lulu Mall Main Atrium',
          point: { lat: 10.0271, lng: 76.3083 },
        },
        notes: 'Traffic delay, shifting to evening',
      },
      userCtx(SELLER_ID),
    );
    expect(rescheduled.state.status).toBe('RESCHEDULED');
    expect(rescheduled.state.proposerId).toBe(SELLER_ID);
    expect(rescheduled.state.exactLocationRevealed).toBe(false);
    expect(rescheduled.state.revealedPoint).toBeNull();
    expect(rescheduled.state.confirmedAt).toBeNull();
    expect(rescheduled.state.safeMeetSpotId).toBeNull();
    expect(rescheduled.state.customLocation?.label).toBe('Lulu Mall Main Atrium');

    // Reschedule back to PROPOSED also resets exactLocationRevealed to false
    const resetProposed = transitionVisit(
      confirmed.state,
      {
        type: 'RESCHEDULE',
        scheduledAt: future8h,
        safeMeetSpotId: SPOT_ID,
        resetToProposed: true,
      },
      userCtx(BUYER_ID),
    );
    expect(resetProposed.state.status).toBe('PROPOSED');
    expect(resetProposed.state.exactLocationRevealed).toBe(false);
    expect(resetProposed.state.revealedPoint).toBeNull();

    // Seller (new proposer) cannot self-confirm the rescheduled visit; buyer must confirm!
    expectDomainErr(
      () =>
        transitionVisit(rescheduled.state, { type: 'CONFIRM' }, userCtx(SELLER_ID)),
      'FORBIDDEN',
      403,
    );

    const reconfirmed = transitionVisit(
      rescheduled.state,
      { type: 'CONFIRM' },
      userCtx(BUYER_ID),
    );
    expect(reconfirmed.state.status).toBe('CONFIRMED');
    expect(reconfirmed.state.exactLocationRevealed).toBe(true);

    // 4. Cancelling a CONFIRMED visit resets exactLocationRevealed to false
    const cancelled = transitionVisit(
      reconfirmed.state,
      { type: 'CANCEL', reason: 'Buyer unable to travel' },
      userCtx(BUYER_ID),
    );
    expect(cancelled.state.status).toBe('CANCELLED');
    expect(isOpenVisitStatus(cancelled.state.status)).toBe(false);
    expect(cancelled.state.exactLocationRevealed).toBe(false);
    expect(cancelled.state.revealedPoint).toBeNull();
    expect(cancelled.state.cancelReason).toBe('Buyer unable to travel');

    // Terminal state rejects subsequent commands
    expectDomainErr(
      () => transitionVisit(cancelled.state, { type: 'CONFIRM' }, userCtx(SELLER_ID)),
      'INVALID_STATE_TRANSITION',
    );

    // 5. Completing (COMPLETED & NO_SHOW) from CONFIRMED
    const completed = transitionVisit(
      reconfirmed.state,
      { type: 'COMPLETE', outcome: 'COMPLETED', notes: 'Smooth handover' },
      userCtx(SELLER_ID),
    );
    expect(completed.state.status).toBe('COMPLETED');
    expect(completed.state.exactLocationRevealed).toBe(false);
    expect(completed.state.revealedPoint).toBeNull();
    expect(completed.state.completedAt).toEqual(NOW);
    expect(completed.events[0]?.type).toBe('VisitCompleted');

    const noShow = transitionVisit(
      reconfirmed.state,
      { type: 'NO_SHOW' },
      userCtx(SELLER_ID),
    );
    expect(noShow.state.status).toBe('NO_SHOW');
    expect(noShow.state.exactLocationRevealed).toBe(false);
    expect(noShow.state.completedAt).toBeNull();
    expect(noShow.events[0]?.type).toBe('VisitNoShow');
  });

  it('validates future scheduled window, location exclusivity, SYSTEM_WORKER cancel, and opt-out reveal', () => {
    expectDomainErr(
      () => assertFutureVisitWindow(new Date('invalid'), NOW),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () => assertFutureVisitWindow(NOW, NOW),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        assertFutureVisitWindow(
          new Date(NOW.getTime() + 10 * MS_PER_MINUTE),
          NOW,
          15,
        ),
      'VALIDATION_ERROR',
    );

    // Same buyer/seller rejected
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: BUYER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );

    // Actor mismatch & non-participant proposer
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(SELLER_ID),
        ),
      'FORBIDDEN',
    );
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: OUTSIDER_ID,
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(OUTSIDER_ID),
        ),
      'FORBIDDEN',
    );

    // Neither or both locations rejected
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
            customLocation: { label: 'Gate', point: { lat: 10, lng: 76 } },
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
            customLocation: { label: '   ', point: { lat: 10, lng: 76 } },
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        proposeVisit(
          {
            id: 'v-bad',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            proposerId: BUYER_ID,
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
            notes: 'n'.repeat(501),
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );

    const shortLeadTime = new Date(NOW.getTime() + 30 * MS_PER_MINUTE);
    const proposed = proposeVisit(
      {
        id: 'visit-short',
        conversationId: CONV_ID,
        listingId: LISTING_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        proposerId: BUYER_ID,
        scheduledAt: shortLeadTime,
        safeMeetSpotId: SPOT_ID,
      },
      userCtx(BUYER_ID),
    );

    // Cannot complete an unconfirmed visit
    expectDomainErr(
      () => transitionVisit(proposed.state, { type: 'COMPLETE' }, userCtx(SELLER_ID)),
      'INVALID_STATE_TRANSITION',
    );

    // Reschedule location conflict & clearing both rejected
    expectDomainErr(
      () =>
        transitionVisit(
          proposed.state,
          {
            type: 'RESCHEDULE',
            scheduledAt: future4h,
            safeMeetSpotId: SPOT_ID,
            customLocation: { label: 'Mall', point: { lat: 10, lng: 76 } },
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        transitionVisit(
          proposed.state,
          {
            type: 'RESCHEDULE',
            scheduledAt: future4h,
            safeMeetSpotId: null,
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );

    // Explicit opt-out revealExactLocation: false on confirm (and < 2h skips reminder job)
    const confirmedNoReveal = transitionVisit(
      proposed.state,
      { type: 'CONFIRM', revealExactLocation: false },
      userCtx(SELLER_ID),
    );
    expect(confirmedNoReveal.state.status).toBe('CONFIRMED');
    expect(confirmedNoReveal.state.exactLocationRevealed).toBe(false);
    expect(confirmedNoReveal.state.revealedPoint).toBeNull();
    expect(
      confirmedNoReveal.effects.some((e) => e.kind === 'SCHEDULE_VISIT_REMINDER'),
    ).toBe(false);

    // SYSTEM_WORKER cancellation allowed (e.g., listing SOLD/REMOVED)
    const sysCancelled = transitionVisit(
      confirmedNoReveal.state,
      { type: 'CANCEL', reason: 'LISTING_CLOSED' },
      workerCtx(),
    );
    expect(sysCancelled.state.status).toBe('CANCELLED');
  });
});

// ============================================================================
// 3. reviewMachine — PUBLISHED -> EDITED | HIDDEN
// ============================================================================

describe('P3-DOM-01 — reviewMachine', () => {
  const completedAt = new Date(NOW.getTime() - MS_PER_DAY);

  it('transitions PUBLISHED -> EDITED (single edit <= 48h) -> HIDDEN (moderator only)', () => {
    // Actor mismatch blocked
    expectDomainErr(
      () =>
        submitReview(
          {
            id: 'rev-1',
            conversationId: CONV_ID,
            listingId: LISTING_ID,
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            reviewerId: BUYER_ID,
            revieweeId: SELLER_ID,
            conversationDealStage: 'COMPLETED',
            dealCompletedAt: completedAt,
            rating: 5,
          },
          userCtx(SELLER_ID),
        ),
      'FORBIDDEN',
    );

    const created = submitReview(
      {
        id: 'rev-1',
        conversationId: CONV_ID,
        listingId: LISTING_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: BUYER_ID,
        revieweeId: SELLER_ID,
        conversationDealStage: 'COMPLETED',
        dealCompletedAt: completedAt,
        rating: 4,
        comment: 'Smooth pickup and accurate description',
        tags: ['PUNCTUAL', 'ITEM_AS_DESCRIBED'],
      },
      userCtx(BUYER_ID),
    );

    expect(created.state.status).toBe('PUBLISHED');
    expect(created.state.editCount).toBe(0);
    expect(created.state.isHidden).toBe(false);
    expect(created.events[0]?.type).toBe('ReviewSubmitted');

    // Non-reviewer cannot edit
    expectDomainErr(
      () =>
        transitionReview(
          created.state,
          { type: 'EDIT', rating: 5 },
          userCtx(SELLER_ID),
        ),
      'FORBIDDEN',
    );

    // Empty edit patch rejected
    expectDomainErr(
      () => transitionReview(created.state, { type: 'EDIT' }, userCtx(BUYER_ID)),
      'VALIDATION_ERROR',
    );

    // Edit after 48h rejected
    expectDomainErr(
      () =>
        transitionReview(
          created.state,
          { type: 'EDIT', rating: 5 },
          userCtx(BUYER_ID, new Date(NOW.getTime() + 49 * MS_PER_HOUR)),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Valid single edit within 48h -> EDITED
    const editTime = new Date(NOW.getTime() + 12 * MS_PER_HOUR);
    const edited = transitionReview(
      created.state,
      {
        type: 'EDIT',
        rating: 5,
        comment: 'Updated: seller even included extra charger!',
        tags: ['PUNCTUAL', 'FAIR_PRICE', 'POLITE'],
      },
      userCtx(BUYER_ID, editTime),
    );
    expect(edited.state.status).toBe('EDITED');
    expect(edited.state.editCount).toBe(1);
    expect(edited.state.rating).toBe(5);
    expect(edited.state.editedAt).toEqual(editTime);

    // Second edit rejected (max 1 edit)
    expectDomainErr(
      () =>
        transitionReview(
          edited.state,
          { type: 'EDIT', rating: 3 },
          userCtx(BUYER_ID, new Date(editTime.getTime() + MS_PER_HOUR)),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Regular user CANNOT hide review
    expectDomainErr(
      () =>
        transitionReview(
          edited.state,
          { type: 'HIDE', reason: 'Abusive text' },
          userCtx(SELLER_ID, editTime),
        ),
      'FORBIDDEN',
      403,
    );

    // Empty or too-long moderator hide reason rejected
    expectDomainErr(
      () =>
        transitionReview(
          edited.state,
          { type: 'HIDE', reason: '   ' },
          modCtx(MOD_A_ID, editTime),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        transitionReview(
          edited.state,
          { type: 'HIDE', reason: 'r'.repeat(501) },
          modCtx(MOD_A_ID, editTime),
        ),
      'VALIDATION_ERROR',
    );

    // Moderator hides review -> HIDDEN
    const hidden = transitionReview(
      edited.state,
      { type: 'HIDE', reason: 'Contains retaliatory personal attack' },
      modCtx(MOD_A_ID, editTime),
    );
    expect(hidden.state.status).toBe('HIDDEN');
    expect(hidden.state.isHidden).toBe(true);
    expect(hidden.state.hiddenById).toBe(MOD_A_ID);

    // Already hidden cannot be hidden or edited again
    expectDomainErr(
      () =>
        transitionReview(
          hidden.state,
          { type: 'HIDE', reason: 'Duplicate hide' },
          adminCtx(ADMIN_ID, editTime),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Partial edit (comment-only) and minimal submitReview inputs (no listingId, tags, requestId)
    const bareCtx: MachineContext = {
      now: NOW,
      actorId: SELLER_ID,
      actor: {
        kind: 'USER',
        userId: SELLER_ID,
        role: 'USER',
        userStatus: 'ACTIVE',
      },
    };
    const sellerReview = submitReview(
      {
        id: 'rev-seller',
        conversationId: CONV_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: SELLER_ID,
        revieweeId: BUYER_ID,
        conversationDealStage: 'AGREED',
        listingStatus: 'SOLD',
        dealCompletedAt: completedAt,
        hasExistingReviewByReviewer: false,
        rating: 5,
      },
      bareCtx,
    );
    expect(sellerReview.state.listingId).toBeNull();
    expect(sellerReview.state.tags).toEqual([]);

    const commentOnlyEdit = transitionReview(
      sellerReview.state,
      { type: 'EDIT', comment: 'Prompt buyer!' },
      bareCtx,
    );
    expect(commentOnlyEdit.state.status).toBe('EDITED');
    expect(commentOnlyEdit.state.rating).toBe(5);
    expect(commentOnlyEdit.state.comment).toBe('Prompt buyer!');

    const ratingOnlyReview = submitReview(
      {
        id: 'rev-rating-only',
        conversationId: CONV_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        reviewerId: SELLER_ID,
        revieweeId: BUYER_ID,
        conversationDealStage: 'COMPLETED',
        dealCompletedAt: completedAt,
        rating: 4,
      },
      bareCtx,
    );
    const ratingOnlyEdit = transitionReview(
      ratingOnlyReview.state,
      { type: 'EDIT', rating: 5 },
      bareCtx,
    );
    expect(ratingOnlyEdit.state.rating).toBe(5);
    expect(ratingOnlyEdit.state.comment).toBeNull();
  });
});

// ============================================================================
// 4. appealMachine — 7d Window, Strict 4-Eyes & ADMIN-Only Tier 4 Overturn
// ============================================================================

describe('P3-DOM-01 — appealMachine', () => {
  const actionTime = new Date(NOW.getTime() - 2 * MS_PER_DAY);

  it('enforces 7d submission window, SUSPENDED owner allowance, strict 4-eyes, and ADMIN-only Tier 4 overturn', () => {
    expect(APPEAL_WINDOW_DAYS).toBe(7);
    expect(toContractAppealStatus('OPEN')).toBe('SUBMITTED');
    expect(toContractAppealStatus('APPROVED_OVERTURNED')).toBe('OVERTURNED');
    expect(toContractAppealStatus('REJECTED_UPHELD')).toBe('UPHELD');
    expect(fromContractAppealStatus('SUBMITTED')).toBe('OPEN');
    expect(fromContractAppealStatus('IN_REVIEW')).toBe('OPEN');
    expect(fromContractAppealStatus('OVERTURNED')).toBe('APPROVED_OVERTURNED');
    expect(fromContractAppealStatus('UPHELD')).toBe('REJECTED_UPHELD');

    // Direct 4-eyes guard checks
    expectDomainErr(
      () =>
        assertFourEyesReviewer({
          reviewerId: MOD_A_ID,
          originalModeratorId: MOD_A_ID,
          appellantId: SELLER_ID,
        }),
      'FORBIDDEN',
      403,
    );
    expectDomainErr(
      () =>
        assertFourEyesReviewer({
          reviewerId: SELLER_ID,
          originalModeratorId: MOD_A_ID,
          appellantId: SELLER_ID,
        }),
      'FORBIDDEN',
      403,
    );

    // SUSPENDED user CAN submit an appeal against a Tier 4 permanent suspension within 7d
    const tier4Appeal = createModerationAppeal(
      {
        id: 'appeal-tier4',
        moderationActionId: 'mod-act-tier4',
        originalModeratorId: MOD_A_ID,
        appellantId: SELLER_ID,
        actionType: 'SUSPEND_USER',
        targetType: 'USER',
        targetId: SELLER_ID,
        actionCreatedAt: actionTime,
        suspensionTier: 4,
        reasonText: 'My account was falsely flagged; attaching invoice proof.',
        evidenceMediaIds: ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'],
      },
      userCtx(SELLER_ID, NOW, 'SUSPENDED'),
    );

    expect(tier4Appeal.state.status).toBe('OPEN');
    expect(tier4Appeal.state.contractStatus).toBe('SUBMITTED');
    expect(tier4Appeal.state.suspensionTier).toBe(4);
    expect(tier4Appeal.state.isTier4PermanentBan).toBe(true);
    expect(tier4Appeal.events[0]?.type).toBe('ModerationAppealSubmitted');

    // 4-eyes self-review rejection: originalModeratorId CANNOT adjudicate!
    expectDomainErr(
      () =>
        decideModerationAppeal(
          tier4Appeal.state,
          {
            type: 'REJECT_UPHOLD',
            reasonCode: 'SCAM_CONFIRMED',
            decisionNote: 'Trying to review my own ban',
          },
          adminCtx(MOD_A_ID),
        ),
      'FORBIDDEN',
      403,
    );

    // 4-eyes appellant self-review rejection: appellantId CANNOT adjudicate even if elevated!
    expectDomainErr(
      () =>
        decideModerationAppeal(
          tier4Appeal.state,
          {
            type: 'APPROVE_OVERTURN',
            reasonCode: 'FALSE_POSITIVE_CLEAR',
          },
          adminCtx(SELLER_ID),
        ),
      'FORBIDDEN',
      403,
    );

    // ADMIN-only Tier 4 overturn: distinct MODERATOR rejected with 403 FORBIDDEN!
    expectDomainErr(
      () =>
        decideModerationAppeal(
          tier4Appeal.state,
          {
            type: 'APPROVE_OVERTURN',
            reasonCode: 'FALSE_POSITIVE_CLEAR',
            decisionNote: 'Moderator attempting Tier 4 overturn',
          },
          modCtx(MOD_B_ID),
        ),
      'FORBIDDEN',
      403,
    );

    // Distinct ADMIN succeeds in overturning Tier 4 permanent suspension -> APPROVED_OVERTURNED
    const overturnedTier4 = transitionAppeal(
      tier4Appeal.state,
      {
        type: 'APPROVE_OVERTURN',
        counterActionId: 'mod-act-unsuspend-1',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        decisionNote: 'Verified ownership documents',
      },
      adminCtx(ADMIN_ID),
    );
    expect(overturnedTier4.state.status).toBe('APPROVED_OVERTURNED');
    expect(overturnedTier4.state.contractStatus).toBe('OVERTURNED');
    expect(overturnedTier4.state.reviewerId).toBe(ADMIN_ID);
    expect(overturnedTier4.events.map((e) => e.type)).toEqual([
      'ModerationActionRecorded',
      'UserUnsuspended',
    ]);
    expect(overturnedTier4.effects[0]).toMatchObject({
      kind: 'LIFT_USER_SUSPENSION',
      userId: SELLER_ID,
      clearBannedIdentityHashes: true,
    });

    // Terminal appeal cannot be decided again
    expectDomainErr(
      () =>
        decideModerationAppeal(
          overturnedTier4.state,
          { type: 'REJECT_UPHOLD', reasonCode: 'LATE_CHANGE' },
          adminCtx(ADMIN_ID),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Distinct MODERATOR CAN overturn listing REMOVE / Tier 3 suspension, and CAN uphold
    const listingAppeal = createModerationAppeal(
      {
        id: 'appeal-listing',
        moderationActionId: 'mod-act-listing',
        originalModeratorId: MOD_A_ID,
        appellantId: SELLER_ID,
        actionType: 'REMOVE',
        targetType: 'LISTING',
        targetId: LISTING_ID,
        actionCreatedAt: actionTime,
        reasonText: 'Genuine item with original purchase receipt attached.',
      },
      userCtx(SELLER_ID),
    );

    const listingOverturned = decideModerationAppeal(
      listingAppeal.state,
      {
        type: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        decisionNote: 'Receipt verified',
      },
      modCtx(MOD_B_ID),
    );
    expect(listingOverturned.state.status).toBe('APPROVED_OVERTURNED');
    expect(listingOverturned.effects[0]).toMatchObject({
      kind: 'RESTORE_MODERATED_LISTING',
      listingId: LISTING_ID,
    });

    const upheld = decideModerationAppeal(
      listingAppeal.state,
      {
        type: 'REJECT_UPHOLD',
        reasonCode: 'PROHIBITED_COUNTERFEIT',
        decisionNote: 'Serial number invalid',
      },
      modCtx(MOD_B_ID),
    );
    expect(upheld.state.status).toBe('REJECTED_UPHELD');
    expect(upheld.state.contractStatus).toBe('UPHELD');
  });

  it('rejects expired (> 7d), duplicate, non-owner, DELETED actor, non-appealable actions, and invalid payloads', () => {
    // > 7d window closed
    const over7dAgo = new Date(
      NOW.getTime() - APPEAL_WINDOW_DAYS * MS_PER_DAY - 1,
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-late',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REJECT',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: over7dAgo,
            reasonText: 'Submitting after 7 day window expired.',
          },
          userCtx(SELLER_ID),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Clock before actionCreatedAt
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-clock',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REJECT',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: new Date(NOW.getTime() + 5000),
            reasonText: 'Clock skew appeal submission test.',
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );

    // DELETED user or non-owner blocked
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-del',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REJECT',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Deleted account trying to appeal.',
          },
          userCtx(SELLER_ID, NOW, 'DELETED'),
        ),
      'FORBIDDEN',
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-other',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: OUTSIDER_ID,
            affectedOwnerId: SELLER_ID,
            actionType: 'REJECT',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Outsider trying to appeal someone else action.',
          },
          userCtx(OUTSIDER_ID),
        ),
      'FORBIDDEN',
    );

    // Non-appealable action type (APPROVE)
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-approve',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'APPROVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Cannot appeal an APPROVE action.',
          },
          userCtx(SELLER_ID),
        ),
      'INVALID_STATE_TRANSITION',
    );

    // Duplicate appeal conflict
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-dup',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Second appeal on same action.',
            hasExistingAppealForAction: true,
          },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
    );

    // Reason too short / too long & evidenceMediaIds validation
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-short',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Too short',
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-long',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'x'.repeat(2001),
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-ev-dup',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Duplicate evidence media IDs test.',
            evidenceMediaIds: ['m-1', 'm-1'],
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-ev-empty',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Empty evidence media ID test.',
            evidenceMediaIds: ['   '],
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        createModerationAppeal(
          {
            id: 'a-ev-max',
            moderationActionId: 'ma-1',
            originalModeratorId: MOD_A_ID,
            appellantId: SELLER_ID,
            actionType: 'REMOVE',
            targetType: 'LISTING',
            targetId: LISTING_ID,
            actionCreatedAt: actionTime,
            reasonText: 'Exceeding max evidence media IDs.',
            evidenceMediaIds: Array.from(
              { length: MAX_APPEAL_EVIDENCE_MEDIA_IDS + 1 },
              (_, i) => `media-${i}`,
            ),
          },
          userCtx(SELLER_ID),
        ),
      'VALIDATION_ERROR',
    );

    // Decision validation errors (bad reasonCode / decisionNote too long)
    const openAppeal = createModerationAppeal(
      {
        id: 'a-valid',
        moderationActionId: 'ma-valid',
        originalModeratorId: MOD_A_ID,
        appellantId: SELLER_ID,
        actionType: 'REMOVE',
        targetType: 'LISTING',
        targetId: LISTING_ID,
        actionCreatedAt: actionTime,
        reasonText: 'Valid appeal for decision input validation.',
      },
      userCtx(SELLER_ID),
    );
    expectDomainErr(
      () =>
        decideModerationAppeal(
          openAppeal.state,
          { type: 'REJECT_UPHOLD', reasonCode: 'X' },
          modCtx(MOD_B_ID),
        ),
      'VALIDATION_ERROR',
    );
    expectDomainErr(
      () =>
        decideModerationAppeal(
          openAppeal.state,
          {
            type: 'REJECT_UPHOLD',
            reasonCode: 'VALID_CODE',
            decisionNote: 'n'.repeat(1001),
          },
          modCtx(MOD_B_ID),
        ),
      'VALIDATION_ERROR',
    );
  });
});

// ============================================================================
// 5. VisitService & AppealService (Injectable Unit-of-Work Repositories)
// ============================================================================

function createInMemoryVisitHarness() {
  const conversations = new Map<
    string,
    VisitConversationContext & { exactLocationRevealedToBuyer: boolean }
  >([
    [
      CONV_ID,
      {
        id: CONV_ID,
        listingId: LISTING_ID,
        buyerId: BUYER_ID,
        sellerId: SELLER_ID,
        status: 'OPEN',
        dealStage: 'NEGOTIATING',
        exactLocationRevealedToBuyer: false,
      },
    ],
  ]);

  const listings = new Map<string, VisitListingContext>([
    [
      LISTING_ID,
      {
        id: LISTING_ID,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        exactLocation: { lat: 9.9312, lng: 76.2673 },
        locationPrecision: 'APPROXIMATE',
      },
    ],
  ]);

  const spots = new Map<string, SafeMeetSpotContext>([
    [
      SPOT_ID,
      {
        id: SPOT_ID,
        enabled: true,
        point: { lat: 10.0159, lng: 76.3419 },
      },
    ],
    [
      'spot-disabled',
      {
        id: 'spot-disabled',
        enabled: false,
        point: { lat: 10.0, lng: 76.3 },
      },
    ],
  ]);

  const visits = new Map<string, VisitSnapshot>();
  let forceCasNull = false;

  const tx: VisitTx = {
    async findConversationForUpdate(conversationId) {
      return conversations.get(conversationId) ?? null;
    },
    async findListingById(listingId) {
      return listings.get(listingId) ?? null;
    },
    async findSafeMeetSpotById(spotId) {
      return spots.get(spotId) ?? null;
    },
    async findOpenVisitForConversation(conversationId) {
      for (const v of visits.values()) {
        if (v.conversationId === conversationId && isOpenVisitStatus(v.status)) {
          return v;
        }
      }
      return null;
    },
    async findVisitForUpdate(visitId) {
      return visits.get(visitId) ?? null;
    },
    async createVisit(snapshot) {
      visits.set(snapshot.id, snapshot);
      return snapshot;
    },
    async updateVisitWithCas(visitId, expectedVersion, next) {
      if (forceCasNull) return null;
      const cur = visits.get(visitId);
      if (!cur || cur.version !== expectedVersion) return null;
      visits.set(visitId, next);
      return next;
    },
    async updateConversationVisitState(input) {
      const cur = conversations.get(input.conversationId);
      if (!cur) return;
      conversations.set(input.conversationId, {
        ...cur,
        dealStage: (input.dealStage ?? cur.dealStage) as DealStage,
        exactLocationRevealedToBuyer:
          input.exactLocationRevealedToBuyer ?? cur.exactLocationRevealedToBuyer,
      });
    },
  };

  const repo: VisitRepository = {
    runInTransaction: (fn) => fn(tx),
  };

  return {
    conversations,
    listings,
    spots,
    visits,
    setForceCasNull(val: boolean) {
      forceCasNull = val;
    },
    service: new VisitService({ repo, generateId: () => 'gen-visit-1' }),
  };
}

function createInMemoryAppealHarness() {
  const actions = new Map<string, ContestedModerationActionContext>([
    [
      'act-listing-remove',
      {
        id: 'act-listing-remove',
        moderatorId: MOD_A_ID,
        actionType: 'REMOVE',
        targetType: 'LISTING',
        targetId: LISTING_ID,
        targetListingId: LISTING_ID,
        targetUserId: null,
        affectedOwnerId: SELLER_ID,
        suspensionTier: null,
        createdAt: new Date(NOW.getTime() - MS_PER_DAY),
      },
    ],
    [
      'act-tier4-ban',
      {
        id: 'act-tier4-ban',
        moderatorId: MOD_A_ID,
        actionType: 'SUSPEND_USER',
        targetType: 'USER',
        targetId: SELLER_ID,
        targetListingId: null,
        targetUserId: SELLER_ID,
        affectedOwnerId: SELLER_ID,
        suspensionTier: 4,
        isTier4PermanentBan: true,
        createdAt: new Date(NOW.getTime() - MS_PER_DAY),
      },
    ],
  ]);

  const appeals = new Map<string, AppealSnapshot>();
  const restoredListings: string[] = [];
  const unsuspendedUsers: Array<{ userId: string; clearHashes: boolean }> = [];
  const clearedSignalTargets: string[] = [];
  let forceCasNull = false;
  let seq = 0;

  const tx: AppealTx = {
    async findModerationActionById(id) {
      return actions.get(id) ?? null;
    },
    async findAppealByModerationActionId(actionId) {
      for (const a of appeals.values()) {
        if (a.moderationActionId === actionId) return a;
      }
      return null;
    },
    async findAppealForUpdate(appealId) {
      return appeals.get(appealId) ?? null;
    },
    async createAppeal(snapshot) {
      appeals.set(snapshot.id, snapshot);
      return snapshot;
    },
    async updateAppealWithCas(appealId, expectedVersion, next) {
      if (forceCasNull) return null;
      const cur = appeals.get(appealId);
      if (!cur || cur.version !== expectedVersion) return null;
      appeals.set(appealId, next);
      return next;
    },
    async restoreListing(input) {
      restoredListings.push(input.listingId);
    },
    async liftUserSuspension(input) {
      unsuspendedUsers.push({
        userId: input.userId,
        clearHashes: input.clearBannedIdentityHashes,
      });
    },
    async clearFalsePositiveRiskSignals(targetId) {
      clearedSignalTargets.push(targetId);
    },
  };

  const repo: AppealRepository = {
    runInTransaction: (fn) => fn(tx),
  };

  return {
    actions,
    appeals,
    restoredListings,
    unsuspendedUsers,
    clearedSignalTargets,
    setForceCasNull(val: boolean) {
      forceCasNull = val;
    },
    service: new AppealService({
      repo,
      generateId: () => {
        seq += 1;
        return `gen-appeal-${seq}`;
      },
    }),
  };
}

describe('P3-DOM-01 — VisitService & AppealService', () => {
  it('executes VisitService propose -> confirm -> reschedule -> confirm -> complete & cancel with conversation dealStage/reveal sync', async () => {
    const h = createInMemoryVisitHarness();
    const tPlus3h = new Date(NOW.getTime() + 3 * MS_PER_HOUR);
    const tPlus6h = new Date(NOW.getTime() + 6 * MS_PER_HOUR);

    // Missing conversation, missing/disabled spot
    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            conversationId: 'missing-conv',
            proposerId: BUYER_ID,
            scheduledAt: tPlus3h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(BUYER_ID),
        ),
      'NOT_FOUND',
    );

    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            conversationId: CONV_ID,
            proposerId: BUYER_ID,
            scheduledAt: tPlus3h,
            safeMeetSpotId: 'missing-spot',
          },
          userCtx(BUYER_ID),
        ),
      'NOT_FOUND',
    );

    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            conversationId: CONV_ID,
            proposerId: BUYER_ID,
            scheduledAt: tPlus3h,
            safeMeetSpotId: 'spot-disabled',
          },
          userCtx(BUYER_ID),
        ),
      'VALIDATION_ERROR',
    );

    // Propose visit
    const proposed = await h.service.proposeVisit(
      {
        conversationId: CONV_ID,
        proposerId: BUYER_ID,
        scheduledAt: tPlus3h,
        safeMeetSpotId: SPOT_ID,
      },
      userCtx(BUYER_ID),
    );
    expect(proposed.visit.id).toBe('gen-visit-1');
    expect(proposed.visit.exactLocationRevealed).toBe(false);

    // Duplicate open visit in same conversation -> 409 CONFLICT
    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            conversationId: CONV_ID,
            proposerId: SELLER_ID,
            scheduledAt: tPlus6h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
      409,
    );

    // Version conflict check
    await expectDomainErrAsync(
      () =>
        h.service.confirmVisit(
          { visitId: proposed.visit.id, expectedVersion: 99 },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
      409,
    );

    // Confirm visit -> sets conversation dealStage = VISIT_SCHEDULED & exactLocationRevealedToBuyer = true
    const confirmed = await h.service.confirmVisit(
      { visitId: proposed.visit.id, expectedVersion: 1 },
      userCtx(SELLER_ID),
    );
    expect(confirmed.visit.status).toBe('CONFIRMED');
    expect(confirmed.visit.exactLocationRevealed).toBe(true);
    expect(h.conversations.get(CONV_ID)?.dealStage).toBe('VISIT_SCHEDULED');
    expect(h.conversations.get(CONV_ID)?.exactLocationRevealedToBuyer).toBe(true);

    // Reschedule visit -> revokes exactLocationRevealedToBuyer
    const rescheduled = await h.service.rescheduleVisit(
      {
        visitId: confirmed.visit.id,
        scheduledAt: tPlus6h,
        safeMeetSpotId: SPOT_ID,
        expectedVersion: 2,
      },
      userCtx(BUYER_ID),
    );
    expect(rescheduled.visit.status).toBe('RESCHEDULED');
    expect(rescheduled.visit.exactLocationRevealed).toBe(false);
    expect(h.conversations.get(CONV_ID)?.exactLocationRevealedToBuyer).toBe(
      false,
    );

    // CAS failure simulation
    h.setForceCasNull(true);
    await expectDomainErrAsync(
      () =>
        h.service.confirmVisit(
          { visitId: rescheduled.visit.id },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
    );
    h.setForceCasNull(false);

    // Re-confirm & complete -> sets conversation dealStage = COMPLETED & revokes reveal
    await h.service.confirmVisit(
      { visitId: rescheduled.visit.id },
      userCtx(SELLER_ID),
    );
    const completed = await h.service.completeVisit(
      { visitId: rescheduled.visit.id, outcome: 'COMPLETED' },
      userCtx(BUYER_ID),
    );
    expect(completed.visit.status).toBe('COMPLETED');
    expect(h.conversations.get(CONV_ID)?.dealStage).toBe('COMPLETED');
    expect(h.conversations.get(CONV_ID)?.exactLocationRevealedToBuyer).toBe(
      false,
    );

    // Propose & cancel a new visit once previous is terminal
    const second = await h.service.proposeVisit(
      {
        id: 'visit-2',
        conversationId: CONV_ID,
        proposerId: SELLER_ID,
        scheduledAt: tPlus6h,
        safeMeetSpotId: SPOT_ID,
      },
      userCtx(SELLER_ID),
    );
    const cancelled = await h.service.cancelVisit(
      { visitId: second.visit.id, reason: 'Item sold elsewhere' },
      userCtx(SELLER_ID),
    );
    expect(cancelled.visit.status).toBe('CANCELLED');

    // Closed conversation or SOLD listing blocks new visit proposal
    h.listings.set(LISTING_ID, {
      ...h.listings.get(LISTING_ID)!,
      status: 'SOLD',
    });
    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            id: 'visit-3',
            conversationId: CONV_ID,
            proposerId: BUYER_ID,
            scheduledAt: tPlus6h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(BUYER_ID),
        ),
      'INVALID_STATE_TRANSITION',
    );

    h.conversations.set(CONV_ID, {
      ...h.conversations.get(CONV_ID)!,
      status: 'BLOCKED',
    });
    await expectDomainErrAsync(
      () =>
        h.service.proposeVisit(
          {
            id: 'visit-4',
            conversationId: CONV_ID,
            proposerId: BUYER_ID,
            scheduledAt: tPlus6h,
            safeMeetSpotId: SPOT_ID,
          },
          userCtx(BUYER_ID),
        ),
      'INVALID_STATE_TRANSITION',
    );
  });

  it('executes AppealService submitAppeal & 4-eyes decideAppeal with atomic listing restore and ADMIN-only Tier 4 suspension lift', async () => {
    const h = createInMemoryAppealHarness();

    await expectDomainErrAsync(
      () =>
        h.service.submitAppeal(
          {
            moderationActionId: 'missing-action',
            appellantId: SELLER_ID,
            reasonText: 'Appealing missing moderation action.',
          },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );

    // 1. Listing REMOVE appeal -> overturned by distinct MODERATOR -> restores listing!
    const listingAppeal = await h.service.submitAppeal(
      {
        moderationActionId: 'act-listing-remove',
        appellantId: SELLER_ID,
        reasonText: 'Original invoice attached proving item authenticity.',
      },
      userCtx(SELLER_ID),
    );
    expect(listingAppeal.appeal.status).toBe('OPEN');

    // Duplicate appeal rejected with 409 CONFLICT
    await expectDomainErrAsync(
      () =>
        h.service.submitAppeal(
          {
            moderationActionId: 'act-listing-remove',
            appellantId: SELLER_ID,
            reasonText: 'Trying to submit a duplicate appeal.',
          },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
      409,
    );

    // 4-eyes violation in service rejected with 403 FORBIDDEN
    await expectDomainErrAsync(
      () =>
        h.service.decideAppeal(
          {
            appealId: listingAppeal.appeal.id,
            decision: 'APPROVE_OVERTURN',
            reasonCode: 'FALSE_POSITIVE_CLEAR',
          },
          modCtx(MOD_A_ID),
        ),
      'FORBIDDEN',
      403,
    );

    const listingDecided = await h.service.decideAppeal(
      {
        appealId: listingAppeal.appeal.id,
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        decisionNote: 'Authentic receipt verified',
        expectedVersion: 1,
      },
      modCtx(MOD_B_ID),
    );
    expect(listingDecided.appeal.status).toBe('APPROVED_OVERTURNED');
    expect(listingDecided.listingRestored).toBe(true);
    expect(listingDecided.suspensionLifted).toBe(false);
    expect(h.restoredListings).toEqual([LISTING_ID]);
    expect(h.clearedSignalTargets).toContain(LISTING_ID);

    // 2. Tier 4 permanent suspension appeal -> MODERATOR rejected (403), ADMIN lifts suspension!
    const tier4Appeal = await h.service.submitAppeal(
      {
        moderationActionId: 'act-tier4-ban',
        appellantId: SELLER_ID,
        reasonText: 'Compromised session resolved and KYC verified.',
      },
      userCtx(SELLER_ID, NOW, 'SUSPENDED'),
    );

    await expectDomainErrAsync(
      () =>
        h.service.decideAppeal(
          {
            appealId: tier4Appeal.appeal.id,
            decision: 'APPROVE_OVERTURN',
            reasonCode: 'FALSE_POSITIVE_CLEAR',
          },
          modCtx(MOD_B_ID),
        ),
      'FORBIDDEN',
      403,
    );

    // CAS conflict check
    h.setForceCasNull(true);
    await expectDomainErrAsync(
      () =>
        h.service.decideAppeal(
          {
            appealId: tier4Appeal.appeal.id,
            decision: 'APPROVE_OVERTURN',
            reasonCode: 'FALSE_POSITIVE_CLEAR',
          },
          adminCtx(ADMIN_ID),
        ),
      'CONFLICT',
    );
    h.setForceCasNull(false);

    const tier4Decided = await h.service.decideAppeal(
      {
        appealId: tier4Appeal.appeal.id,
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        decisionNote: 'Admin verified identity recovery',
      },
      adminCtx(ADMIN_ID),
    );
    expect(tier4Decided.appeal.status).toBe('APPROVED_OVERTURNED');
    expect(tier4Decided.suspensionLifted).toBe(true);
    expect(tier4Decided.listingRestored).toBe(false);
    expect(h.unsuspendedUsers).toEqual([
      { userId: SELLER_ID, clearHashes: true },
    ]);
    expect(h.clearedSignalTargets).toContain(SELLER_ID);

    // Uphold decision + missing appeal / version mismatch checks in AppealService
    await expectDomainErrAsync(
      () =>
        h.service.decideAppeal(
          {
            appealId: 'missing-appeal',
            decision: 'REJECT_UPHOLD',
            reasonCode: 'SCAM_CONFIRMED',
          },
          adminCtx(ADMIN_ID),
        ),
      'NOT_FOUND',
    );

    h.actions.set('act-listing-reject', {
      id: 'act-listing-reject',
      moderatorId: MOD_A_ID,
      actionType: 'REJECT',
      targetType: 'LISTING',
      targetId: LISTING_ID,
      targetListingId: LISTING_ID,
      targetUserId: null,
      affectedOwnerId: SELLER_ID,
      suspensionTier: null,
      createdAt: new Date(NOW.getTime() - MS_PER_DAY),
    });
    const rejectAppeal = await h.service.submitAppeal(
      {
        moderationActionId: 'act-listing-reject',
        appellantId: SELLER_ID,
        reasonText: 'Appealing listing rejection with clear photos.',
        evidenceMediaIds: ['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'],
      },
      userCtx(SELLER_ID),
    );
    await expectDomainErrAsync(
      () =>
        h.service.decideAppeal(
          {
            appealId: rejectAppeal.appeal.id,
            decision: 'REJECT_UPHOLD',
            reasonCode: 'WRONG_CATEGORY',
            expectedVersion: 9,
          },
          modCtx(MOD_B_ID),
        ),
      'CONFLICT',
    );
    const upheldRes = await h.service.decideAppeal(
      {
        appealId: rejectAppeal.appeal.id,
        decision: 'REJECT_UPHOLD',
        reasonCode: 'WRONG_CATEGORY',
        decisionNote: 'Category still mismatched',
      },
      modCtx(MOD_B_ID),
    );
    expect(upheldRes.appeal.status).toBe('REJECTED_UPHELD');
    expect(upheldRes.counterActionId).toBeNull();
    expect(upheldRes.listingRestored).toBe(false);
    expect(upheldRes.suspensionLifted).toBe(false);
  });

  it('covers VisitService & AppealService edge branches (default UUID generator, customLocation, missing rows, CAS conflicts, and minimal tx ports)', async () => {
    const tPlus2h = new Date(NOW.getTime() + 2 * MS_PER_HOUR);
    const tPlus5h = new Date(NOW.getTime() + 5 * MS_PER_HOUR);

    let storedVisit: VisitSnapshot | null = null;
    let storedConv: VisitConversationContext | null = {
      id: CONV_ID,
      listingId: LISTING_ID,
      buyerId: BUYER_ID,
      sellerId: SELLER_ID,
      status: 'OPEN',
      dealStage: 'AGREED',
    };
    let storedListing: VisitListingContext | null = {
      id: LISTING_ID,
      sellerId: SELLER_ID,
      status: 'RESERVED',
    };
    let failCas = false;

    const minimalVisitService = new VisitService({
      repo: {
        runInTransaction: (fn) =>
          fn({
            findConversationForUpdate: async () => storedConv,
            findListingById: async () => storedListing,
            findSafeMeetSpotById: async () => null,
            findOpenVisitForConversation: async () => null,
            findVisitForUpdate: async () => storedVisit,
            createVisit: async (snap) => {
              storedVisit = snap;
              return snap;
            },
            updateVisitWithCas: async (_id, _ver, next) => {
              if (failCas) return null;
              storedVisit = next;
              return next;
            },
          }),
      },
    });

    // Missing listing on propose
    const backupListing = storedListing;
    storedListing = null;
    await expectDomainErrAsync(
      () =>
        minimalVisitService.proposeVisit(
          {
            conversationId: CONV_ID,
            proposerId: BUYER_ID,
            scheduledAt: tPlus2h,
            customLocation: {
              label: 'Infopark South Gate',
              point: { lat: 10.01, lng: 76.36 },
            },
          },
          userCtx(BUYER_ID),
        ),
      'NOT_FOUND',
    );
    storedListing = backupListing;

    // Missing visit on confirm / reschedule / cancel / complete
    await expectDomainErrAsync(
      () =>
        minimalVisitService.confirmVisit(
          { visitId: 'missing' },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );
    await expectDomainErrAsync(
      () =>
        minimalVisitService.rescheduleVisit(
          { visitId: 'missing', scheduledAt: tPlus5h },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );
    await expectDomainErrAsync(
      () =>
        minimalVisitService.cancelVisit(
          { visitId: 'missing' },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );
    await expectDomainErrAsync(
      () =>
        minimalVisitService.completeVisit(
          { visitId: 'missing' },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );

    // Propose with customLocation, notes, minLeadMinutes, and default UUID generator
    const proposed = await minimalVisitService.proposeVisit(
      {
        conversationId: CONV_ID,
        proposerId: BUYER_ID,
        scheduledAt: tPlus2h,
        customLocation: {
          label: 'Infopark South Gate',
          point: { lat: 10.01, lng: 76.36 },
        },
        notes: 'Call via chat on arrival',
        minLeadMinutes: 15,
      },
      userCtx(BUYER_ID),
    );
    expect(proposed.visit.id.length).toBeGreaterThan(10);

    // Missing conversation on confirm & reschedule
    const backupConv = storedConv;
    storedConv = null;
    await expectDomainErrAsync(
      () =>
        minimalVisitService.confirmVisit(
          { visitId: proposed.visit.id },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );
    await expectDomainErrAsync(
      () =>
        minimalVisitService.rescheduleVisit(
          { visitId: proposed.visit.id, scheduledAt: tPlus5h },
          userCtx(SELLER_ID),
        ),
      'NOT_FOUND',
    );
    storedConv = backupConv;

    // Reschedule with customLocation, notes, resetToProposed, minLeadMinutes + CAS conflict check
    failCas = true;
    await expectDomainErrAsync(
      () =>
        minimalVisitService.rescheduleVisit(
          {
            visitId: proposed.visit.id,
            scheduledAt: tPlus5h,
            customLocation: {
              label: 'Edappally Metro',
              point: { lat: 10.025, lng: 76.308 },
            },
            notes: 'Updated spot',
            resetToProposed: true,
            minLeadMinutes: 15,
          },
          userCtx(SELLER_ID),
        ),
      'CONFLICT',
    );
    failCas = false;

    const resched = await minimalVisitService.rescheduleVisit(
      {
        visitId: proposed.visit.id,
        scheduledAt: tPlus5h,
        customLocation: {
          label: 'Edappally Metro',
          point: { lat: 10.025, lng: 76.308 },
        },
        notes: 'Updated spot',
        resetToProposed: true,
        minLeadMinutes: 15,
      },
      userCtx(SELLER_ID),
    );
    expect(resched.visit.status).toBe('PROPOSED');

    // Confirm with explicit note, revealExactLocation, and revealedPoint
    const conf = await minimalVisitService.confirmVisit(
      {
        visitId: resched.visit.id,
        note: 'See you at ticket counter',
        revealExactLocation: true,
        revealedPoint: { lat: 10.025, lng: 76.308 },
      },
      userCtx(BUYER_ID),
    );
    expect(conf.visit.revealedPoint).toEqual({ lat: 10.025, lng: 76.308 });

    // CAS conflict on complete & cancel
    failCas = true;
    await expectDomainErrAsync(
      () =>
        minimalVisitService.completeVisit(
          { visitId: conf.visit.id, outcome: 'NO_SHOW', notes: 'Waited 30m' },
          userCtx(BUYER_ID),
        ),
      'CONFLICT',
    );
    await expectDomainErrAsync(
      () =>
        minimalVisitService.cancelVisit(
          { visitId: conf.visit.id },
          userCtx(BUYER_ID),
        ),
      'CONFLICT',
    );
    failCas = false;

    const noShow = await minimalVisitService.completeVisit(
      { visitId: conf.visit.id, outcome: 'NO_SHOW', notes: 'Waited 30m' },
      userCtx(BUYER_ID),
    );
    expect(noShow.visit.status).toBe('NO_SHOW');

    // AppealService with default UUID generator & without optional clearFalsePositiveRiskSignals
    let storedAppeal: AppealSnapshot | null = null;
    const minimalAppealService = new AppealService({
      repo: {
        runInTransaction: (fn) =>
          fn({
            findModerationActionById: async () => ({
              id: 'ma-min',
              moderatorId: MOD_A_ID,
              actionType: 'REMOVE',
              targetType: 'LISTING',
              targetId: LISTING_ID,
              targetListingId: LISTING_ID,
              targetUserId: null,
              affectedOwnerId: SELLER_ID,
              suspensionTier: null,
              createdAt: new Date(NOW.getTime() - MS_PER_HOUR),
            }),
            findAppealByModerationActionId: async () => null,
            findAppealForUpdate: async () => storedAppeal,
            createAppeal: async (snap) => {
              storedAppeal = snap;
              return snap;
            },
            updateAppealWithCas: async (_id, _ver, next) => {
              storedAppeal = next;
              return next;
            },
            restoreListing: async () => undefined,
            liftUserSuspension: async () => undefined,
          }),
      },
    });

    const createdMin = await minimalAppealService.submitAppeal(
      {
        moderationActionId: 'ma-min',
        appellantId: SELLER_ID,
        reasonText: 'Minimal repository port appeal submission test.',
      },
      userCtx(SELLER_ID),
    );
    const decidedMin = await minimalAppealService.decideAppeal(
      {
        appealId: createdMin.appeal.id,
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        counterActionId: 'custom-counter-1',
      },
      modCtx(MOD_B_ID),
    );
    expect(decidedMin.counterActionId).toBe('custom-counter-1');
  });
});
