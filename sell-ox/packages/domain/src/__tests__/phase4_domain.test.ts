import { describe, expect, it } from 'vitest';
import {
  assertNotSelfReservation,
  assertReservationsComplianceApproved,
  assertValidReservationTokenAmount,
  calculatePartnerQuote,
  checkPartnerSla,
  computeMaxReservationTokenInr,
  createPartnerQuote,
  createReservation,
  DomainError,
  INSPECTED_BADGE_LABEL,
  isInspectionPartnerType,
  isReservationHoldExpired,
  MAX_RESERVATION_TOKEN_INR,
  MIN_RESERVATION_TOKEN_INR,
  PARTNER_DEFAULT_SLA_HOURS,
  PartnerService,
  RESERVATION_HOLD_WINDOW_HOURS,
  RESERVATION_HOLD_WINDOW_MS,
  RESERVATIONS_COMPLIANCE_NOT_APPROVED,
  ReservationService,
  transitionPartnerOrder,
  transitionReservation,
  type ListingInspectionBadgeRecord,
  type MachineContext,
  type PartnerListingContext,
  type PartnerOrderSnapshot,
  type PartnerRepository,
  type PartnerTx,
  type PartnerWebhookEventRecord,
  type ReservationListingContext,
  type ReservationPaymentEventRecord,
  type ReservationRepository,
  type ReservationSnapshot,
  type ReservationTx,
} from '../index.js';

const T0 = new Date('2026-12-22T10:00:00.000Z');

function userCtx(
  userId: string,
  now: Date = T0,
  overrides: Partial<MachineContext> = {},
): MachineContext {
  return {
    now,
    actorId: userId,
    actorRole: 'USER',
    actorStatus: 'ACTIVE',
    requestId: 'req-p4-test',
    ...overrides,
  };
}

function workerCtx(now: Date = T0): MachineContext {
  return {
    now,
    actorKind: 'SYSTEM_WORKER',
    requestId: 'req-p4-worker',
  };
}

function adminCtx(adminId = 'admin-1', now: Date = T0): MachineContext {
  return {
    now,
    actorId: adminId,
    actorRole: 'ADMIN',
    actorKind: 'ADMIN',
    actorStatus: 'ACTIVE',
    requestId: 'req-p4-admin',
  };
}

// ============================================================================
// In-Memory UoW Test Fakes for ReservationService & PartnerService
// ============================================================================

function createInMemoryReservationRepo(initialListings: ReservationListingContext[] = []) {
  const listings = new Map<string, ReservationListingContext>(
    initialListings.map((l) => [l.id, { ...l }]),
  );
  const reservations = new Map<string, ReservationSnapshot>();
  const paymentEvents = new Map<string, ReservationPaymentEventRecord>();
  const lockedListings = new Map<string, { reservationId: string; holdExpiresAt: Date }>();
  const unlockedListings: Array<{
    listingId: string;
    reservationId: string;
    markListingSold: boolean;
  }> = [];
  let forceCasFail = false;

  const tx: ReservationTx = {
    async findListingForUpdate(listingId) {
      return listings.get(listingId) ?? null;
    },
    async findActiveReservationForListing(listingId) {
      for (const res of reservations.values()) {
        if (
          res.listingId === listingId &&
          (res.status === 'PENDING_CAPTURE' || res.status === 'HELD')
        ) {
          return res;
        }
      }
      return null;
    },
    async findReservationForUpdate(reservationId) {
      return reservations.get(reservationId) ?? null;
    },
    async findExpiredReservations(now, limit) {
      const expired: ReservationSnapshot[] = [];
      for (const res of reservations.values()) {
        if (
          (res.status === 'PENDING_CAPTURE' || res.status === 'HELD') &&
          now.getTime() >= res.holdExpiresAt.getTime()
        ) {
          expired.push(res);
          if (expired.length >= limit) break;
        }
      }
      return expired;
    },
    async findProcessedPaymentEvent(providerEventId) {
      return paymentEvents.get(providerEventId) ?? null;
    },
    async recordPaymentEvent(record) {
      paymentEvents.set(record.providerEventId, record);
    },
    async createReservation(snapshot) {
      reservations.set(snapshot.id, snapshot);
      return snapshot;
    },
    async updateReservationWithCas(reservationId, expectedVersion, next) {
      if (forceCasFail) return null;
      const existing = reservations.get(reservationId);
      if (!existing || existing.version !== expectedVersion) return null;
      reservations.set(reservationId, next);
      return next;
    },
    async lockListingAsReserved(listingId, reservationId, holdExpiresAt) {
      lockedListings.set(listingId, { reservationId, holdExpiresAt });
      const listing = listings.get(listingId);
      if (listing) {
        listings.set(listingId, { ...listing, status: 'RESERVED' });
      }
    },
    async unlockListingReservation(listingId, reservationId, markListingSold) {
      lockedListings.delete(listingId);
      unlockedListings.push({ listingId, reservationId, markListingSold });
      const listing = listings.get(listingId);
      if (listing) {
        listings.set(listingId, {
          ...listing,
          status: markListingSold ? 'SOLD' : 'ACTIVE',
        });
      }
    },
  };

  const repo: ReservationRepository = {
    async runInTransaction<T>(fn: (t: ReservationTx) => Promise<T>): Promise<T> {
      return fn(tx);
    },
  };

  return {
    repo,
    listings,
    reservations,
    paymentEvents,
    lockedListings,
    unlockedListings,
    setForceCasFail(v: boolean) {
      forceCasFail = v;
    },
  };
}

function createInMemoryPartnerRepo(initialListings: PartnerListingContext[] = []) {
  const listings = new Map<string, PartnerListingContext>(
    initialListings.map((l) => [l.id, { ...l }]),
  );
  const orders = new Map<string, PartnerOrderSnapshot>();
  const webhookEvents = new Map<string, PartnerWebhookEventRecord>();
  const issuedBadges: ListingInspectionBadgeRecord[] = [];
  let forceCasFail = false;

  const tx: PartnerTx = {
    async findListingById(listingId) {
      return listings.get(listingId) ?? null;
    },
    async findOrderForUpdate(orderId) {
      return orders.get(orderId) ?? null;
    },
    async findOverdueOrders(now, limit) {
      const overdue: PartnerOrderSnapshot[] = [];
      for (const order of orders.values()) {
        if (
          (order.status === 'BOOKED' || order.status === 'IN_PROGRESS') &&
          order.slaDueAt !== null &&
          now.getTime() >= order.slaDueAt.getTime()
        ) {
          overdue.push(order);
          if (overdue.length >= limit) break;
        }
      }
      return overdue;
    },
    async findProcessedWebhookEvent(webhookEventId) {
      return webhookEvents.get(webhookEventId) ?? null;
    },
    async recordWebhookEvent(record) {
      webhookEvents.set(record.webhookEventId, record);
    },
    async createOrder(snapshot) {
      orders.set(snapshot.id, snapshot);
      return snapshot;
    },
    async updateOrderWithCas(orderId, expectedVersion, next) {
      if (forceCasFail) return null;
      const existing = orders.get(orderId);
      if (!existing || existing.version !== expectedVersion) return null;
      orders.set(orderId, next);
      return next;
    },
    async issueListingInspectionBadge(record) {
      issuedBadges.push(record);
    },
  };

  const repo: PartnerRepository = {
    async runInTransaction<T>(fn: (t: PartnerTx) => Promise<T>): Promise<T> {
      return fn(tx);
    },
  };

  return {
    repo,
    listings,
    orders,
    webhookEvents,
    issuedBadges,
    setForceCasFail(v: boolean) {
      forceCasFail = v;
    },
  };
}

// ============================================================================
// 1. Reservation Machine Tests
// ============================================================================

describe('P4-DOM-01 — reservationMachine (pure zero-I/O)', () => {
  it('enforces fail-closed compliance gate (undefined / false -> FORBIDDEN / RESERVATIONS_COMPLIANCE_NOT_APPROVED)', () => {
    expect(() => assertReservationsComplianceApproved()).toThrowError(DomainError);
    expect(() => assertReservationsComplianceApproved(false)).toThrowError(DomainError);

    try {
      createReservation(
        {
          id: 'res-1',
          listingId: 'lst-1',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          listingPriceInr: 100_000,
          amountInr: 2_000,
        },
        userCtx('buyer-1'),
      );
      expect.fail('Expected fail-closed compliance error');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      const domainErr = err as DomainError;
      expect(domainErr.code).toBe('FORBIDDEN');
      expect(domainErr.message).toContain(RESERVATIONS_COMPLIANCE_NOT_APPROVED);
      expect(domainErr.details?.[0]?.issue).toBe(RESERVATIONS_COMPLIANCE_NOT_APPROVED);
    }

    expect(() => assertReservationsComplianceApproved(true)).not.toThrow();
  });

  it('enforces token hold cap (<= min(25_000, floor(price * 0.05)), min 100 INR) and listing price bounds', () => {
    // ₹1,00,000 -> 5% = ₹5,000
    expect(computeMaxReservationTokenInr(100_000)).toBe(5_000);
    expect(assertValidReservationTokenAmount(100, 100_000)).toBe(5_000);
    expect(assertValidReservationTokenAmount(5_000, 100_000)).toBe(5_000);
    expect(() => assertValidReservationTokenAmount(99, 100_000)).toThrow(/minimum|>= ₹100/i);
    expect(() => assertValidReservationTokenAmount(5_001, 100_000)).toThrow(/exceeds cap/i);

    // ₹10,00,000 -> 5% = ₹50,000, capped at ₹25,000
    expect(computeMaxReservationTokenInr(1_000_000)).toBe(MAX_RESERVATION_TOKEN_INR);
    expect(assertValidReservationTokenAmount(25_000, 1_000_000)).toBe(25_000);
    expect(() => assertValidReservationTokenAmount(25_001, 1_000_000)).toThrow(/25000/);

    // Listing price too low for ₹100 minimum (e.g. ₹1,500 -> 5% = ₹75 < ₹100)
    expect(() => assertValidReservationTokenAmount(MIN_RESERVATION_TOKEN_INR, 1_500)).toThrow(
      /too low/,
    );
    expect(() => computeMaxReservationTokenInr(0)).toThrow(DomainError);
    expect(() => computeMaxReservationTokenInr(1999.5)).toThrow(DomainError);
  });

  it('enforces buyer != seller, actor match, listing ACTIVE, active hold uniqueness, and <= 72h window', () => {
    expect(() => assertNotSelfReservation('u1', 'u1')).toThrow(/own listing/);

    // Actor mismatch
    expect(() =>
      createReservation(
        {
          id: 'res-a',
          listingId: 'lst-1',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          listingPriceInr: 100_000,
          amountInr: 1_000,
          complianceApproved: true,
        },
        userCtx('other-user'),
      ),
    ).toThrow(/match reservation buyerId/);

    // Self-reservation
    expect(() =>
      createReservation(
        {
          id: 'res-b',
          listingId: 'lst-1',
          buyerId: 'seller-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          listingPriceInr: 100_000,
          amountInr: 1_000,
          complianceApproved: true,
        },
        userCtx('seller-1'),
      ),
    ).toThrow(/own listing/);

    // Already has active hold
    expect(() =>
      createReservation(
        {
          id: 'res-c',
          listingId: 'lst-1',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          listingPriceInr: 100_000,
          amountInr: 1_000,
          complianceApproved: true,
          hasActiveReservationOnListing: true,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/already has an active reservation/);

    // Non-ACTIVE listing
    expect(() =>
      createReservation(
        {
          id: 'res-d',
          listingId: 'lst-1',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'SOLD',
          listingPriceInr: 100_000,
          amountInr: 1_000,
          complianceApproved: true,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/Only ACTIVE listings/);

    // Hold window > 72h rejected
    expect(() =>
      createReservation(
        {
          id: 'res-e',
          listingId: 'lst-1',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          listingPriceInr: 100_000,
          amountInr: 1_000,
          complianceApproved: true,
          holdWindowHours: RESERVATION_HOLD_WINDOW_HOURS + 1,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/72/);
  });

  it('transitions PENDING_CAPTURE -> HELD idempotently and supports mutual / direct release to seller', () => {
    const created = createReservation(
      {
        id: 'res-1',
        listingId: 'lst-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        listingPriceInr: 200_000,
        amountInr: 5_000,
        complianceApproved: true,
      },
      userCtx('buyer-1', T0),
    );

    expect(created.state.status).toBe('PENDING_CAPTURE');
    expect(created.events[0]?.type).toBe('ReservationCreated');
    expect(created.effects[0]?.kind).toBe('SCHEDULE_RESERVATION_EXPIRY');

    // Empty providerEventId rejected
    expect(() =>
      transitionReservation(
        created.state,
        { type: 'CAPTURE_PAYMENT', providerEventId: '   ' },
        workerCtx(T0),
      ),
    ).toThrow(/providerEventId/);

    // Compliance revoked before capture rejected
    expect(() =>
      transitionReservation(
        created.state,
        { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-1', complianceApproved: false },
        workerCtx(T0),
      ),
    ).toThrow(/RESERVATIONS_COMPLIANCE_NOT_APPROVED/);

    // Capture payment at T0 + 5m -> 72h hold window anchored at capture time
    const tCapture = new Date(T0.getTime() + 5 * 60_000);
    const captured = transitionReservation(
      created.state,
      {
        type: 'CAPTURE_PAYMENT',
        providerEventId: 'evt-pay-1',
        providerPaymentId: 'pay_123',
        complianceApproved: true,
      },
      workerCtx(tCapture),
    );

    expect(captured.state.status).toBe('HELD');
    expect(captured.state.captureEventId).toBe('evt-pay-1');
    expect(captured.state.providerPaymentId).toBe('pay_123');
    expect(captured.state.holdExpiresAt.getTime()).toBe(
      tCapture.getTime() + RESERVATION_HOLD_WINDOW_MS,
    );
    expect(captured.effects.some((e) => e.kind === 'LOCK_LISTING_RESERVATION')).toBe(true);

    // Idempotent duplicate capture returns no-op
    const duplicate = transitionReservation(
      captured.state,
      { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-pay-1' },
      workerCtx(tCapture),
    );
    expect(duplicate.state).toEqual(captured.state);
    expect(duplicate.events).toHaveLength(0);
    expect(duplicate.effects).toHaveLength(0);

    // Different capture event ID conflicts
    expect(() =>
      transitionReservation(
        captured.state,
        { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-pay-DIFF' },
        workerCtx(tCapture),
      ),
    ).toThrow(/different payment capture event/);

    // Seller cannot release with requireBuyerApproval=true before buyer approves
    expect(() =>
      transitionReservation(
        captured.state,
        { type: 'RELEASE_TO_SELLER', requireBuyerApproval: true },
        userCtx('seller-1', tCapture),
      ),
    ).toThrow(/Mutual buyer approval/);

    // Third party cannot approve or release
    expect(() =>
      transitionReservation(
        captured.state,
        { type: 'APPROVE_RELEASE' },
        userCtx('intruder', tCapture),
      ),
    ).toThrow(DomainError);
    expect(() =>
      transitionReservation(
        captured.state,
        { type: 'RELEASE_TO_SELLER' },
        userCtx('intruder', tCapture),
      ),
    ).toThrow(DomainError);

    // Two-step mutual approval: seller approves, then buyer approves -> auto-releases!
    const sellerApproved = transitionReservation(
      captured.state,
      { type: 'APPROVE_RELEASE' },
      userCtx('seller-1', tCapture),
    );
    expect(sellerApproved.state.status).toBe('HELD');
    expect(sellerApproved.state.sellerReleaseApproved).toBe(true);
    expect(sellerApproved.state.buyerReleaseApproved).toBe(false);

    const mutualReleased = transitionReservation(
      sellerApproved.state,
      { type: 'APPROVE_RELEASE' },
      userCtx('buyer-1', tCapture),
    );
    expect(mutualReleased.state.status).toBe('RELEASED_TO_SELLER');
    expect(mutualReleased.events[0]?.type).toBe('ReservationReleased');
    expect(mutualReleased.effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'DISBURSE_PAYOUT_TO_SELLER', amountInr: 5_000 }),
        expect.objectContaining({ kind: 'UNLOCK_LISTING_RESERVATION', markListingSold: true }),
      ]),
    );

    // Cannot transition terminal reservation again
    expect(() =>
      transitionReservation(
        mutualReleased.state,
        { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-x' },
        workerCtx(tCapture),
      ),
    ).toThrow(/Cannot capture/);
    expect(() =>
      transitionReservation(mutualReleased.state, { type: 'EXPIRE' }, workerCtx(tCapture)),
    ).toThrow(/Cannot expire/);
    expect(() =>
      transitionReservation(mutualReleased.state, { type: 'CANCEL' }, workerCtx(tCapture)),
    ).toThrow(/Cannot cancel/);
    expect(() =>
      transitionReservation(
        mutualReleased.state,
        { type: 'REFUND_TO_BUYER' },
        workerCtx(tCapture),
      ),
    ).toThrow(/Cannot refund/);
    expect(() =>
      transitionReservation(
        mutualReleased.state,
        { type: 'RELEASE_TO_SELLER' },
        userCtx('buyer-1', tCapture),
      ),
    ).toThrow(/Cannot release/);
    expect(() =>
      transitionReservation(
        mutualReleased.state,
        { type: 'APPROVE_RELEASE' },
        userCtx('buyer-1', tCapture),
      ),
    ).toThrow(/Cannot approve/);
  });

  it('auto-refunds buyer on 72h hold expiry, seller cancellation, and explicit refund', () => {
    const created = createReservation(
      {
        id: 'res-2',
        listingId: 'lst-2',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        listingPriceInr: 100_000,
        amountInr: 4_000,
        complianceApproved: true,
      },
      userCtx('buyer-1', T0),
    );

    // Pre-capture cancellation by buyer does NOT issue refund
    const cancelledPending = transitionReservation(
      created.state,
      { type: 'CANCEL', reason: 'Changed mind' },
      userCtx('buyer-1', T0),
    );
    expect(cancelledPending.state.status).toBe('CANCELLED');
    expect(cancelledPending.state.refundIssued).toBe(false);
    expect(cancelledPending.effects).toHaveLength(0);

    // Pre-capture expiry does NOT issue refund
    const tAfter72h = new Date(T0.getTime() + RESERVATION_HOLD_WINDOW_MS);
    expect(() =>
      transitionReservation(
        created.state,
        { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-late' },
        workerCtx(tAfter72h),
      ),
    ).toThrow(/expired/);
    const expiredPending = transitionReservation(
      created.state,
      { type: 'EXPIRE' },
      workerCtx(tAfter72h),
    );
    expect(expiredPending.state.status).toBe('EXPIRED');
    expect(expiredPending.state.refundIssued).toBe(false);
    expect(isReservationHoldExpired(expiredPending.state, tAfter72h)).toBe(false);

    // Capture into HELD
    const held = transitionReservation(
      created.state,
      { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-2' },
      workerCtx(T0),
    ).state;

    // Cannot expire before 72h
    const tBefore72h = new Date(T0.getTime() + RESERVATION_HOLD_WINDOW_MS - 1_000);
    expect(isReservationHoldExpired(held, tBefore72h)).toBe(false);
    expect(() =>
      transitionReservation(held, { type: 'EXPIRE' }, workerCtx(tBefore72h)),
    ).toThrow(/not reached/);

    // Buyer cannot unilaterally cancel or self-refund while HELD before 72h expiry
    expect(() =>
      transitionReservation(held, { type: 'CANCEL' }, userCtx('buyer-1', tBefore72h)),
    ).toThrow(/unilaterally cancel/);
    expect(() =>
      transitionReservation(held, { type: 'REFUND_TO_BUYER' }, userCtx('buyer-1', tBefore72h)),
    ).toThrow(/72h hold expiry/);
    expect(() =>
      transitionReservation(held, { type: 'CANCEL' }, userCtx('stranger', tBefore72h)),
    ).toThrow(/participants/);

    // Seller cancellation while HELD -> auto-refunds buyer & unlocks listing
    const sellerCancelled = transitionReservation(
      held,
      { type: 'CANCEL', reason: 'Item damaged' },
      userCtx('seller-1', tBefore72h),
    );
    expect(sellerCancelled.state.status).toBe('CANCELLED');
    expect(sellerCancelled.state.refundIssued).toBe(true);
    expect(sellerCancelled.events.map((e) => e.type)).toEqual([
      'ReservationCancelled',
      'ReservationRefunded',
    ]);
    expect(sellerCancelled.effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'ISSUE_BUYER_REFUND',
          buyerId: 'buyer-1',
          amountInr: 4_000,
        }),
        expect.objectContaining({ kind: 'UNLOCK_LISTING_RESERVATION', markListingSold: false }),
      ]),
    );

    // 72h Hold expiry while HELD -> auto-refunds buyer & blocks release
    expect(isReservationHoldExpired(held, tAfter72h)).toBe(true);
    expect(() =>
      transitionReservation(
        held,
        { type: 'RELEASE_TO_SELLER' },
        userCtx('buyer-1', tAfter72h),
      ),
    ).toThrow(/expired/);
    expect(() =>
      transitionReservation(
        held,
        { type: 'APPROVE_RELEASE' },
        userCtx('buyer-1', tAfter72h),
      ),
    ).toThrow(/expired/);

    const expiredHeld = transitionReservation(held, { type: 'EXPIRE' }, workerCtx(tAfter72h));
    expect(expiredHeld.state.status).toBe('EXPIRED');
    expect(expiredHeld.state.refundIssued).toBe(true);
    expect(expiredHeld.effects.some((e) => e.kind === 'ISSUE_BUYER_REFUND')).toBe(true);

    // Buyer can also claim REFUND_TO_BUYER directly once 72h window has expired
    const buyerRefundAfterExpiry = transitionReservation(
      held,
      { type: 'REFUND_TO_BUYER', reason: 'Seller unresponsive after 72h' },
      userCtx('buyer-1', tAfter72h),
    );
    expect(buyerRefundAfterExpiry.state.status).toBe('REFUNDED_TO_BUYER');
    expect(buyerRefundAfterExpiry.state.refundIssued).toBe(true);

    // Admin can also refund or release
    const adminRefund = transitionReservation(
      held,
      { type: 'REFUND_TO_BUYER' },
      adminCtx('adm-1', tBefore72h),
    );
    expect(adminRefund.state.status).toBe('REFUNDED_TO_BUYER');

    // System worker refund & cancel without requestId or actorId covers remaining machine branches
    const noReqWorker: MachineContext = { now: T0, actorKind: 'SYSTEM_WORKER' };
    const noReqBuyer: MachineContext = { now: T0, actorId: 'buyer-1', actorStatus: 'ACTIVE' };
    const plainCreated = createReservation(
      {
        id: 'res-noreq',
        listingId: 'lst-2',
        buyerId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        listingPriceInr: 100_000,
        amountInr: 2_000,
        complianceApproved: true,
        holdWindowHours: 48,
      },
      noReqBuyer,
    ).state;
    const plainHeld = transitionReservation(
      plainCreated,
      { type: 'CAPTURE_PAYMENT', providerEventId: 'evt-noreq', holdWindowHours: 24 },
      noReqWorker,
    ).state;
    expect(
      transitionReservation(plainHeld, { type: 'REFUND_TO_BUYER' }, noReqWorker).state.status,
    ).toBe('REFUNDED_TO_BUYER');
    expect(
      transitionReservation(plainHeld, { type: 'CANCEL' }, noReqWorker).state.status,
    ).toBe('CANCELLED');
    expect(
      transitionReservation(
        plainHeld,
        { type: 'RELEASE_TO_SELLER', markListingSold: false },
        noReqBuyer,
      ).effects,
    ).toContainEqual(
      expect.objectContaining({ kind: 'UNLOCK_LISTING_RESERVATION', markListingSold: false }),
    );
    expect(
      transitionReservation(
        plainHeld,
        { type: 'EXPIRE' },
        { now: new Date(T0.getTime() + 25 * 3_600_000), actorKind: 'SYSTEM_WORKER' },
      ).state.status,
    ).toBe('EXPIRED');
  });
});

// ============================================================================
// 2. Partner Order Machine Tests
// ============================================================================

describe('P4-DOM-01 — partnerOrderMachine (pure zero-I/O)', () => {
  it('calculates quotes and validates partner creation inputs', () => {
    const moversQuote = calculatePartnerQuote({
      partnerType: 'MOVERS',
      distanceKm: 12.4,
      floorsWithoutLift: 2,
      fragileHandling: true,
    });
    // Base 1500 + ceil(12.4)*45 (=585) + 2*200 + 500 = 2985
    expect(moversQuote.totalPriceInr).toBe(2_985);
    expect(moversQuote.defaultSlaHours).toBe(PARTNER_DEFAULT_SLA_HOURS.MOVERS);

    expect(isInspectionPartnerType('MOVERS')).toBe(false);
    expect(isInspectionPartnerType('VEHICLE_INSPECTION')).toBe(true);
    expect(isInspectionPartnerType('PROPERTY_LEGAL_CHECK')).toBe(true);

    expect(() =>
      calculatePartnerQuote({ partnerType: 'MOVERS', distanceKm: -1 }),
    ).toThrow(/distanceKm/);
    expect(() =>
      calculatePartnerQuote({ partnerType: 'MOVERS', floorsWithoutLift: -2 }),
    ).toThrow(/floorsWithoutLift/);
    expect(() =>
      calculatePartnerQuote({ partnerType: 'VEHICLE_INSPECTION', baseFeeOverrideInr: 0 }),
    ).toThrow(/baseFeeOverrideInr/);
    expect(() =>
      calculatePartnerQuote({ partnerType: 'INVALID' as never }),
    ).toThrow(/partnerType/);

    // Creation validations
    expect(() =>
      createPartnerQuote(
        {
          id: 'po-err-1',
          listingId: 'lst-1',
          requesterId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'SOLD',
          partnerType: 'MOVERS',
          partnerProviderKey: 'porter-kl',
          quotedPriceInr: 1_500,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/ACTIVE or RESERVED/);

    expect(() =>
      createPartnerQuote(
        {
          id: 'po-err-2',
          listingId: 'lst-1',
          requesterId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          partnerType: 'MOVERS',
          partnerProviderKey: '  ',
          quotedPriceInr: 1_500,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/partnerProviderKey/);

    expect(() =>
      createPartnerQuote(
        {
          id: 'po-err-3',
          listingId: 'lst-1',
          requesterId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          partnerType: 'MOVERS',
          partnerProviderKey: 'porter-kl',
          quotedPriceInr: 0,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/quotedPriceInr/);

    expect(() =>
      createPartnerQuote(
        {
          id: 'po-err-4',
          listingId: 'lst-1',
          requesterId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          partnerType: 'MOVERS',
          partnerProviderKey: 'porter-kl',
          quotedPriceInr: 1_500,
          quoteTtlMinutes: 0,
        },
        userCtx('buyer-1'),
      ),
    ).toThrow(/quoteTtlMinutes/);

    expect(() =>
      createPartnerQuote(
        {
          id: 'po-err-5',
          listingId: 'lst-1',
          requesterId: 'buyer-1',
          sellerId: 'seller-1',
          listingStatus: 'ACTIVE',
          partnerType: 'MOVERS',
          partnerProviderKey: 'porter-kl',
          quotedPriceInr: 1_500,
        },
        userCtx('other-user'),
      ),
    ).toThrow(/requesterId/);
  });

  it('issues inspectionBadgeIssued = true ONLY for VEHICLE_INSPECTION / PROPERTY_LEGAL_CHECK with passed: true', () => {
    // 1. VEHICLE_INSPECTION with passed: true -> issues badge
    const vQuoted = createPartnerQuote(
      {
        id: 'po-veh-pass',
        listingId: 'lst-car-1',
        requesterId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        partnerType: 'VEHICLE_INSPECTION',
        partnerProviderKey: 'autocheck-kochi',
        quotedPriceInr: 1_499,
      },
      userCtx('buyer-1', T0),
    ).state;

    const vBooked = transitionPartnerOrder(
      vQuoted,
      { type: 'BOOK', externalOrderId: 'ext-v1' },
      userCtx('buyer-1', T0),
    );
    expect(vBooked.state.status).toBe('BOOKED');
    expect(vBooked.state.slaDueAt?.getTime()).toBe(T0.getTime() + 48 * 3_600_000);

    const vInProgress = transitionPartnerOrder(
      vBooked.state,
      { type: 'START_PROGRESS', webhookEventId: 'wh-v1-start' },
      workerCtx(T0),
    );
    expect(vInProgress.state.status).toBe('IN_PROGRESS');

    // Duplicate webhook event is idempotent no-op
    const vInProgressDup = transitionPartnerOrder(
      vInProgress.state,
      { type: 'START_PROGRESS', webhookEventId: 'wh-v1-start' },
      workerCtx(T0),
    );
    expect(vInProgressDup.events).toHaveLength(0);
    expect(vInProgressDup.state.version).toBe(vInProgress.state.version);

    // Different webhook repeating IN_PROGRESS is also deduplicated cleanly
    const vInProgressDup2 = transitionPartnerOrder(
      vInProgress.state,
      { type: 'START_PROGRESS', webhookEventId: 'wh-v1-start-retry' },
      workerCtx(T0),
    );
    expect(vInProgressDup2.events).toHaveLength(0);

    // Missing `passed` boolean on inspection completion throws validation error
    expect(() =>
      transitionPartnerOrder(
        vInProgress.state,
        { type: 'COMPLETE', webhookEventId: 'wh-v1-bad' },
        workerCtx(T0),
      ),
    ).toThrow(/passed/);

    const vCompleted = transitionPartnerOrder(
      vInProgress.state,
      {
        type: 'COMPLETE',
        webhookEventId: 'wh-v1-done',
        inspection: {
          passed: true,
          reportUrl: 'https://reports.onwaymarket.in/veh-1.pdf',
          summary: 'Engine & chassis verified',
        },
      },
      workerCtx(T0),
    );
    expect(vCompleted.state.status).toBe('COMPLETED');
    expect(vCompleted.state.inspectionPassed).toBe(true);
    expect(vCompleted.state.inspectionBadgeIssued).toBe(true);
    expect(vCompleted.events.map((e) => e.type)).toEqual([
      'PartnerOrderCompleted',
      'ListingInspectionBadgeIssued',
    ]);
    expect(vCompleted.effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'ISSUE_LISTING_INSPECTION_BADGE',
          listingId: 'lst-car-1',
          badgeLabel: INSPECTED_BADGE_LABEL,
        }),
      ]),
    );

    // Duplicate COMPLETE webhook is idempotent no-op
    const vCompletedDup = transitionPartnerOrder(
      vCompleted.state,
      { type: 'COMPLETE', webhookEventId: 'wh-v1-done', passed: true },
      workerCtx(T0),
    );
    expect(vCompletedDup.events).toHaveLength(0);
    expect(vCompletedDup.effects).toHaveLength(0);

    // 2. PROPERTY_LEGAL_CHECK with passed: false -> NO badge issued
    const pQuoted = createPartnerQuote(
      {
        id: 'po-prop-fail',
        listingId: 'lst-plot-1',
        requesterId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'RESERVED',
        partnerType: 'PROPERTY_LEGAL_CHECK',
        partnerProviderKey: 'kerala-title-verify',
        quotedPriceInr: 4_999,
      },
      userCtx('buyer-1', T0),
    ).state;
    const pBooked = transitionPartnerOrder(pQuoted, { type: 'BOOK' }, userCtx('buyer-1', T0)).state;
    const pInProg = transitionPartnerOrder(
      pBooked,
      { type: 'START_PROGRESS' },
      workerCtx(T0),
    ).state;
    const pCompletedFail = transitionPartnerOrder(
      pInProg,
      { type: 'COMPLETE', passed: false },
      workerCtx(T0),
    );
    expect(pCompletedFail.state.status).toBe('COMPLETED');
    expect(pCompletedFail.state.inspectionPassed).toBe(false);
    expect(pCompletedFail.state.inspectionBadgeIssued).toBe(false);
    expect(
      pCompletedFail.effects.some((e) => e.kind === 'ISSUE_LISTING_INSPECTION_BADGE'),
    ).toBe(false);

    // 3. MOVERS completing even with passed: true -> NEVER issues inspection badge
    const mQuoted = createPartnerQuote(
      {
        id: 'po-mov-1',
        listingId: 'lst-sofa-1',
        requesterId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        partnerType: 'MOVERS',
        partnerProviderKey: 'kochi-movers',
        quotedPriceInr: 2_000,
      },
      userCtx('buyer-1', T0),
    ).state;
    const mBooked = transitionPartnerOrder(mQuoted, { type: 'BOOK' }, userCtx('buyer-1', T0)).state;
    const mInProg = transitionPartnerOrder(
      mBooked,
      { type: 'START_PROGRESS' },
      workerCtx(T0),
    ).state;
    const mCompleted = transitionPartnerOrder(
      mInProg,
      { type: 'COMPLETE', passed: true },
      workerCtx(T0),
    );
    expect(mCompleted.state.status).toBe('COMPLETED');
    expect(mCompleted.state.inspectionPassed).toBeNull();
    expect(mCompleted.state.inspectionBadgeIssued).toBe(false);
    expect(mCompleted.effects.some((e) => e.kind === 'ISSUE_LISTING_INSPECTION_BADGE')).toBe(false);
  });

  it('tracks slaDueAt vs ctx.now (checkPartnerSla), transitions to SLA_BREACHED, and handles cancellations', () => {
    const quoted = createPartnerQuote(
      {
        id: 'po-sla-1',
        listingId: 'lst-1',
        requesterId: 'buyer-1',
        sellerId: 'seller-1',
        listingStatus: 'ACTIVE',
        partnerType: 'MOVERS',
        partnerProviderKey: 'porter-kl',
        quotedPriceInr: 1_800,
      },
      userCtx('buyer-1', T0),
    ).state;

    // Not applicable while QUOTED
    expect(checkPartnerSla(quoted, userCtx('buyer-1', T0))).toEqual(
      expect.objectContaining({ applicable: false, breached: false }),
    );

    // Booking validations: wrong actor, expired quote, past scheduledAt, invalid slaHours/slaDueAt
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'BOOK' }, userCtx('other', T0)),
    ).toThrow(/requester/);
    expect(() =>
      transitionPartnerOrder(
        quoted,
        { type: 'BOOK' },
        userCtx('buyer-1', new Date(T0.getTime() + 61 * 60_000)),
      ),
    ).toThrow(/quote has expired/);
    expect(() =>
      transitionPartnerOrder(
        quoted,
        { type: 'BOOK', scheduledAt: new Date(T0.getTime() - 1_000) },
        userCtx('buyer-1', T0),
      ),
    ).toThrow(/past/);
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'BOOK', slaHours: 0 }, userCtx('buyer-1', T0)),
    ).toThrow(/slaHours/);
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'BOOK', slaDueAt: T0 }, userCtx('buyer-1', T0)),
    ).toThrow(/future/);

    const scheduledAt = new Date(T0.getTime() + 2 * 3_600_000);
    const booked = transitionPartnerOrder(
      quoted,
      { type: 'BOOK', scheduledAt, slaHours: 10 },
      userCtx('buyer-1', T0),
    ).state;

    // Before SLA due time -> not breached
    const tMidway = new Date(scheduledAt.getTime() + 5 * 3_600_000);
    const midSla = checkPartnerSla(booked, { now: tMidway });
    expect(midSla.applicable).toBe(true);
    expect(midSla.breached).toBe(false);
    expect(midSla.remainingMs).toBe(5 * 3_600_000);

    expect(() =>
      transitionPartnerOrder(booked, { type: 'CHECK_SLA' }, workerCtx(tMidway)),
    ).toThrow(/not been breached/);

    // At / after SLA due time -> breached!
    const tOverdue = new Date(scheduledAt.getTime() + 10 * 3_600_000 + 60_000);
    const overdueSla = checkPartnerSla(booked, tOverdue);
    expect(overdueSla.breached).toBe(true);
    expect(overdueSla.overdueMs).toBe(60_000);

    const breached = transitionPartnerOrder(
      booked,
      { type: 'CHECK_SLA', webhookEventId: 'sla-evt-1' },
      workerCtx(tOverdue),
    );
    expect(breached.state.status).toBe('SLA_BREACHED');
    expect(breached.events[0]?.type).toBe('PartnerOrderSlaBreached');
    expect(breached.effects.some((e) => e.kind === 'RECORD_PARTNER_SLA_BREACH')).toBe(true);
    expect(checkPartnerSla(breached.state, tOverdue).breached).toBe(true);

    // Duplicate SLA event idempotent
    expect(
      transitionPartnerOrder(
        breached.state,
        { type: 'CHECK_SLA', webhookEventId: 'sla-evt-1' },
        workerCtx(tOverdue),
      ).events,
    ).toHaveLength(0);

    // Invalid state transitions & cancellation checks
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'COMPLETE', passed: true }, workerCtx(T0)),
    ).toThrow(/Cannot complete/);
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'START_PROGRESS' }, workerCtx(T0)),
    ).toThrow(/Cannot start/);
    expect(() =>
      transitionPartnerOrder(quoted, { type: 'CHECK_SLA' }, workerCtx(T0)),
    ).toThrow(/Cannot mark SLA/);
    expect(() =>
      transitionPartnerOrder(booked, { type: 'BOOK' }, userCtx('buyer-1', T0)),
    ).toThrow(/Cannot book/);
    expect(() =>
      transitionPartnerOrder(booked, { type: 'START_PROGRESS', webhookEventId: '  ' }, workerCtx(T0)),
    ).toThrow(/webhookEventId/);
    expect(() =>
      transitionPartnerOrder(booked, { type: 'CANCEL' }, userCtx('outsider', T0)),
    ).toThrow(/requester or listing seller/);

    const cancelled = transitionPartnerOrder(
      booked,
      { type: 'CANCEL', reason: 'Seller rescheduled', webhookEventId: 'wh-cancel-1' },
      userCtx('seller-1', T0),
    );
    expect(cancelled.state.status).toBe('CANCELLED');
    expect(
      transitionPartnerOrder(
        cancelled.state,
        { type: 'CANCEL', webhookEventId: 'wh-cancel-1' },
        workerCtx(T0),
      ).events,
    ).toHaveLength(0);
    expect(() =>
      transitionPartnerOrder(cancelled.state, { type: 'CANCEL' }, workerCtx(T0)),
    ).toThrow(/Cannot cancel/);
  });
});

// ============================================================================
// 3. ReservationService Tests (Transactional UoW)
// ============================================================================

describe('P4-DOM-01 — ReservationService', () => {
  it('fails closed by default when complianceApproved is omitted or false', async () => {
    const store = createInMemoryReservationRepo([
      { id: 'lst-1', sellerId: 'seller-1', status: 'ACTIVE', priceInr: 100_000 },
    ]);
    const defaultService = new ReservationService({ repo: store.repo });

    await expect(
      defaultService.createReservation(
        { listingId: 'lst-1', buyerId: 'buyer-1', amountInr: 2_000 },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/RESERVATIONS_COMPLIANCE_NOT_APPROVED/);

    let flagEnabled = false;
    const dynamicService = new ReservationService({
      repo: store.repo,
      complianceApproved: () => flagEnabled,
    });

    await expect(
      dynamicService.createReservation(
        { listingId: 'lst-1', buyerId: 'buyer-1', amountInr: 2_000 },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/RESERVATIONS_COMPLIANCE_NOT_APPROVED/);

    flagEnabled = true;
    const created = await dynamicService.createReservation(
      { id: 'res-dyn', listingId: 'lst-1', buyerId: 'buyer-1', amountInr: 2_000 },
      userCtx('buyer-1'),
    );
    expect(created.reservation.status).toBe('PENDING_CAPTURE');

    // If flag flipped off before capture, capture also fails closed
    flagEnabled = false;
    await expect(
      dynamicService.capturePayment(
        { reservationId: 'res-dyn', providerEventId: 'evt-1' },
        workerCtx(),
      ),
    ).rejects.toThrow(/RESERVATIONS_COMPLIANCE_NOT_APPROVED/);
  });

  it('enforces single active hold per listing, idempotent providerEventId capture, release, refund, cancel & expiry sweep', async () => {
    const store = createInMemoryReservationRepo([
      { id: 'lst-1', sellerId: 'seller-1', status: 'ACTIVE', priceInr: 200_000 },
      { id: 'lst-2', sellerId: 'seller-1', status: 'ACTIVE', priceInr: 150_000 },
      { id: 'lst-3', sellerId: 'seller-1', status: 'ACTIVE', priceInr: 300_000 },
      { id: 'lst-free', sellerId: 'seller-1', status: 'ACTIVE', priceInr: null },
    ]);

    let seq = 0;
    const service = new ReservationService({
      repo: store.repo,
      complianceApproved: true,
      generateId: () => `res-gen-${++seq}`,
    });

    await expect(
      service.createReservation(
        { listingId: 'missing', buyerId: 'buyer-1', amountInr: 1_000 },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/not found/);

    await expect(
      service.createReservation(
        { listingId: 'lst-free', buyerId: 'buyer-1', amountInr: 1_000 },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/positive INR price/);

    // First hold on lst-1 succeeds
    const r1 = await service.createReservation(
      { listingId: 'lst-1', conversationId: 'conv-1', buyerId: 'buyer-1', amountInr: 5_000 },
      userCtx('buyer-1', T0),
    );
    expect(r1.reservation.id).toBe('res-gen-1');

    // Second concurrent hold on lst-1 conflicts
    await expect(
      service.createReservation(
        { listingId: 'lst-1', buyerId: 'buyer-2', amountInr: 3_000 },
        userCtx('buyer-2', T0),
      ),
    ).rejects.toThrow(/already has an active reservation/);

    // Validation & notFound on capture
    await expect(
      service.capturePayment({ reservationId: r1.reservation.id, providerEventId: ' ' }, workerCtx()),
    ).rejects.toThrow(/providerEventId/);
    await expect(
      service.capturePayment({ reservationId: 'unknown', providerEventId: 'evt-x' }, workerCtx()),
    ).rejects.toThrow(/not found/);

    // First capture locks listing as RESERVED
    const cap1 = await service.capturePayment(
      {
        reservationId: r1.reservation.id,
        providerEventId: 'rzp_evt_101',
        providerPaymentId: 'pay_101',
        expectedVersion: 1,
      },
      workerCtx(T0),
    );
    expect(cap1.deduplicated).toBe(false);
    expect(cap1.reservation.status).toBe('HELD');
    expect(store.listings.get('lst-1')?.status).toBe('RESERVED');

    // Replay with same providerEventId deduplicates cleanly
    const cap1Replay = await service.capturePayment(
      { reservationId: r1.reservation.id, providerEventId: 'rzp_evt_101' },
      workerCtx(T0),
    );
    expect(cap1Replay.deduplicated).toBe(true);
    expect(cap1Replay.events).toHaveLength(0);

    // Version mismatch throws conflict
    await expect(
      service.releaseToSeller(
        { reservationId: r1.reservation.id, expectedVersion: 99 },
        userCtx('buyer-1', T0),
      ),
    ).rejects.toThrow(/version conflict/);

    // Mutual approveRelease + releaseToSeller marks listing SOLD
    const approvedSeller = await service.approveRelease(
      { reservationId: r1.reservation.id },
      userCtx('seller-1', T0),
    );
    expect(approvedSeller.reservation.status).toBe('HELD');

    const released = await service.releaseToSeller(
      { reservationId: r1.reservation.id, requireBuyerApproval: false },
      userCtx('buyer-1', T0),
    );
    expect(released.reservation.status).toBe('RELEASED_TO_SELLER');
    expect(store.listings.get('lst-1')?.status).toBe('SOLD');

    // Flow 2 on lst-2: capture -> seller cancel -> auto-refund & listing unlocked back to ACTIVE
    const r2 = await service.createReservation(
      { listingId: 'lst-2', buyerId: 'buyer-1', amountInr: 3_000 },
      userCtx('buyer-1', T0),
    );
    await service.capturePayment(
      { reservationId: r2.reservation.id, providerEventId: 'rzp_evt_102' },
      workerCtx(T0),
    );
    const cancelled2 = await service.cancelReservation(
      { reservationId: r2.reservation.id, reason: 'Seller unavailable' },
      userCtx('seller-1', T0),
    );
    expect(cancelled2.reservation.status).toBe('CANCELLED');
    expect(cancelled2.reservation.refundIssued).toBe(true);
    expect(store.listings.get('lst-2')?.status).toBe('ACTIVE');

    // Flow 3 on lst-2 (now unlocked!): new reservation -> capture -> explicit refundToBuyer
    const r2b = await service.createReservation(
      { listingId: 'lst-2', buyerId: 'buyer-2', amountInr: 3_000 },
      userCtx('buyer-2', T0),
    );
    await service.capturePayment(
      { reservationId: r2b.reservation.id, providerEventId: 'rzp_evt_102b' },
      workerCtx(T0),
    );
    const refunded2b = await service.refundToBuyer(
      { reservationId: r2b.reservation.id, reason: 'Mutual cancellation' },
      userCtx('seller-1', T0),
    );
    expect(refunded2b.reservation.status).toBe('REFUNDED_TO_BUYER');
    expect(store.listings.get('lst-2')?.status).toBe('ACTIVE');

    // Flow 4 on lst-3: capture -> 72h expiry sweep auto-refunds & unlocks listing
    const r3 = await service.createReservation(
      { listingId: 'lst-3', buyerId: 'buyer-1', amountInr: 6_000 },
      userCtx('buyer-1', T0),
    );
    await service.capturePayment(
      { reservationId: r3.reservation.id, providerEventId: 'rzp_evt_103' },
      workerCtx(T0),
    );

    await expect(service.sweepExpiredHolds({ limit: 0 }, workerCtx(T0))).rejects.toThrow(/limit/);

    const tExpired = new Date(T0.getTime() + RESERVATION_HOLD_WINDOW_MS + 1_000);
    const sweep = await service.sweepExpiredHolds({ limit: 50 }, workerCtx(tExpired));
    expect(sweep.sweptCount).toBe(1);
    expect(sweep.refundedCount).toBe(1);
    expect(sweep.results[0]?.reservation.status).toBe('EXPIRED');
    expect(sweep.results[0]?.reservation.refundIssued).toBe(true);
    expect(store.listings.get('lst-3')?.status).toBe('ACTIVE');

    // CAS failure paths & edge cases (defaultId, pre-HELD state dedup, competing hold, missing records)
    const defaultIdSvc = new ReservationService({
      repo: store.repo,
      complianceApproved: true,
    });
    const r4 = await defaultIdSvc.createReservation(
      {
        listingId: 'lst-3',
        buyerId: 'buyer-2',
        amountInr: 5_000,
        holdWindowHours: 48,
      },
      userCtx('buyer-2', tExpired),
    );
    expect(r4.reservation.id.length).toBeGreaterThan(10);

    // Explicit call-level complianceApproved: false rejected even when service gate is true
    await expect(
      defaultIdSvc.createReservation(
        {
          listingId: 'lst-3',
          buyerId: 'buyer-2',
          amountInr: 5_000,
          complianceApproved: false,
        },
        userCtx('buyer-2', tExpired),
      ),
    ).rejects.toThrow(/RESERVATIONS_COMPLIANCE_NOT_APPROVED/);

    store.setForceCasFail(true);
    await expect(
      defaultIdSvc.capturePayment(
        {
          reservationId: r4.reservation.id,
          providerEventId: 'rzp_cas_fail',
          holdWindowHours: 24,
        },
        workerCtx(tExpired),
      ),
    ).rejects.toThrow(/Optimistic lock conflict/);
    await expect(
      defaultIdSvc.cancelReservation({ reservationId: r4.reservation.id }, userCtx('buyer-2', tExpired)),
    ).rejects.toThrow(/Optimistic lock conflict/);
    // Sweep skips when CAS returns null
    const expiredForCas = new Date(tExpired.getTime() + 49 * 3_600_000);
    const skippedSweep = await defaultIdSvc.sweepExpiredHolds(undefined, workerCtx(expiredForCas));
    expect(skippedSweep.sweptCount).toBe(0);
    store.setForceCasFail(false);

    // Snapshot already HELD with matching captureEventId but missing from paymentEvents table
    const preHeld: ReservationSnapshot = {
      ...r4.reservation,
      status: 'HELD',
      captureEventId: 'evt-already-on-row',
      capturedAt: tExpired,
    };
    store.reservations.set(preHeld.id, preHeld);
    const preHeldRes = await defaultIdSvc.capturePayment(
      { reservationId: preHeld.id, providerEventId: 'evt-already-on-row' },
      workerCtx(tExpired),
    );
    expect(preHeldRes.deduplicated).toBe(true);

    // Competing active hold on same listing during capture
    const competingPending: ReservationSnapshot = {
      ...r4.reservation,
      id: 'res-competing',
      status: 'PENDING_CAPTURE',
    };
    store.reservations.set(competingPending.id, competingPending);
    await expect(
      defaultIdSvc.capturePayment(
        { reservationId: competingPending.id, providerEventId: 'evt-competing' },
        workerCtx(tExpired),
      ),
    ).rejects.toThrow(/another active reservation/);
    store.reservations.delete(competingPending.id);

    // Dangling payment event pointing to deleted reservation
    store.paymentEvents.set('evt-dangling', {
      providerEventId: 'evt-dangling',
      reservationId: 'deleted-res',
      processedAt: tExpired,
    });
    await expect(
      defaultIdSvc.capturePayment(
        { reservationId: preHeld.id, providerEventId: 'evt-dangling' },
        workerCtx(tExpired),
      ),
    ).rejects.toThrow(/not found/);
    await expect(
      defaultIdSvc.cancelReservation({ reservationId: 'deleted-res' }, workerCtx(tExpired)),
    ).rejects.toThrow(/not found/);
  });
});

// ============================================================================
// 4. PartnerService Tests (Transactional UoW)
// ============================================================================

describe('P4-DOM-01 — PartnerService', () => {
  it('orchestrates quotes, mode compatibility, bookings, idempotent webhooks, SLA breach detection, and Inspected badge issuance', async () => {
    const store = createInMemoryPartnerRepo([
      { id: 'lst-car', sellerId: 'seller-1', status: 'ACTIVE', modeKey: 'motors' },
      { id: 'lst-plot', sellerId: 'seller-1', status: 'ACTIVE', modeKey: 'real_estate' },
      { id: 'lst-sofa', sellerId: 'seller-1', status: 'ACTIVE', modeKey: 'furniture' },
    ]);

    let seq = 0;
    const service = new PartnerService({
      repo: store.repo,
      generateId: () => `po-gen-${++seq}`,
    });

    // Quote breakdown helper
    const quoteInfo = service.getQuoteBreakdown({
      partnerType: 'PROPERTY_LEGAL_CHECK',
    });
    expect(quoteInfo.totalPriceInr).toBe(4_999);

    // Not found & incompatible mode checks
    await expect(
      service.createQuote(
        {
          listingId: 'missing',
          requesterId: 'buyer-1',
          partnerType: 'MOVERS',
          partnerProviderKey: 'porter-kl',
        },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/not found/);

    await expect(
      service.createQuote(
        {
          listingId: 'lst-sofa',
          requesterId: 'buyer-1',
          partnerType: 'VEHICLE_INSPECTION',
          partnerProviderKey: 'autocheck',
        },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/motors/);

    await expect(
      service.createQuote(
        {
          listingId: 'lst-car',
          requesterId: 'buyer-1',
          partnerType: 'PROPERTY_LEGAL_CHECK',
          partnerProviderKey: 'titlecheck',
        },
        userCtx('buyer-1'),
      ),
    ).rejects.toThrow(/real_estate/);

    // 1. Vehicle inspection end-to-end -> issues "Inspected" badge
    const carOrder = await service.createQuote(
      {
        listingId: 'lst-car',
        conversationId: 'conv-car',
        requesterId: 'buyer-1',
        partnerType: 'VEHICLE_INSPECTION',
        partnerProviderKey: 'autocheck-kl',
      },
      userCtx('buyer-1', T0),
    );
    expect(carOrder.order.status).toBe('QUOTED');
    expect(carOrder.order.quotedPriceInr).toBe(1_499);

    const bookedCar = await service.bookOrder(
      {
        orderId: carOrder.order.id,
        externalOrderId: 'ext-ac-1',
        expectedVersion: 1,
      },
      userCtx('buyer-1', T0),
    );
    expect(bookedCar.order.status).toBe('BOOKED');

    await expect(
      service.syncWebhookStatus(
        { orderId: carOrder.order.id, webhookEventId: '  ', status: 'IN_PROGRESS' },
        workerCtx(T0),
      ),
    ).rejects.toThrow(/webhookEventId/);

    const startedCar = await service.syncWebhookStatus(
      {
        orderId: carOrder.order.id,
        webhookEventId: 'wh-ac-progress',
        status: 'IN_PROGRESS',
      },
      workerCtx(T0),
    );
    expect(startedCar.deduplicated).toBe(false);
    expect(startedCar.order.status).toBe('IN_PROGRESS');

    // Duplicate webhookEventId is deduplicated
    const dupStarted = await service.syncWebhookStatus(
      {
        orderId: carOrder.order.id,
        webhookEventId: 'wh-ac-progress',
        status: 'IN_PROGRESS',
      },
      workerCtx(T0),
    );
    expect(dupStarted.deduplicated).toBe(true);
    expect(dupStarted.events).toHaveLength(0);

    const completedCar = await service.syncWebhookStatus(
      {
        orderId: carOrder.order.id,
        webhookEventId: 'wh-ac-complete',
        status: 'COMPLETED',
        inspection: {
          passed: true,
          reportUrl: 'https://cdn.onwaymarket.in/inspections/lst-car.pdf',
          summary: '200-point check passed',
        },
      },
      workerCtx(T0),
    );
    expect(completedCar.order.status).toBe('COMPLETED');
    expect(completedCar.order.inspectionBadgeIssued).toBe(true);
    expect(store.issuedBadges).toHaveLength(1);
    expect(store.issuedBadges[0]).toEqual(
      expect.objectContaining({
        listingId: 'lst-car',
        orderId: carOrder.order.id,
        partnerType: 'VEHICLE_INSPECTION',
        badgeLabel: 'Inspected',
      }),
    );

    // 2. Property legal check SLA breach detection
    const plotOrder = await service.createQuote(
      {
        listingId: 'lst-plot',
        requesterId: 'buyer-1',
        partnerType: 'PROPERTY_LEGAL_CHECK',
        partnerProviderKey: 'titlecheck-kl',
      },
      userCtx('buyer-1', T0),
    );
    await service.bookOrder(
      { orderId: plotOrder.order.id, slaHours: 24 },
      userCtx('buyer-1', T0),
    );

    await expect(service.detectSlaBreaches({ limit: 0 }, workerCtx(T0))).rejects.toThrow(/limit/);

    // Before 24h -> 0 breaches
    const noBreach = await service.detectSlaBreaches(
      { limit: 20 },
      workerCtx(new Date(T0.getTime() + 12 * 3_600_000)),
    );
    expect(noBreach.breachedCount).toBe(0);

    // At 25h -> SLA_BREACHED
    const breachRes = await service.detectSlaBreaches(
      { limit: 20 },
      workerCtx(new Date(T0.getTime() + 25 * 3_600_000)),
    );
    expect(breachRes.breachedCount).toBe(1);
    expect(breachRes.results[0]?.order.status).toBe('SLA_BREACHED');

    // 3. Movers booking & cancellation (via webhook and direct cancelOrder)
    const mover1 = await service.createQuote(
      {
        listingId: 'lst-sofa',
        requesterId: 'buyer-1',
        partnerType: 'MOVERS',
        partnerProviderKey: 'porter-kl',
        distanceKm: 8,
        floorsWithoutLift: 1,
        fragileHandling: true,
      },
      userCtx('buyer-1', T0),
    );
    await service.bookOrder({ orderId: mover1.order.id }, userCtx('buyer-1', T0));
    const cancelledByWebhook = await service.syncWebhookStatus(
      {
        orderId: mover1.order.id,
        webhookEventId: 'wh-mov-cancel',
        status: 'CANCELLED',
        cancellationReason: 'Truck breakdown',
      },
      workerCtx(T0),
    );
    expect(cancelledByWebhook.order.status).toBe('CANCELLED');

    const mover2 = await service.createQuote(
      {
        listingId: 'lst-sofa',
        requesterId: 'buyer-1',
        partnerType: 'MOVERS',
        partnerProviderKey: 'porter-kl',
        quotedPriceInr: 1_900,
      },
      userCtx('buyer-1', T0),
    );
    await expect(
      service.cancelOrder({ orderId: mover2.order.id, expectedVersion: 9 }, userCtx('buyer-1', T0)),
    ).rejects.toThrow(/version conflict/);

    const cancelledDirect = await service.cancelOrder(
      { orderId: mover2.order.id, reason: 'Buyer picked up directly' },
      userCtx('buyer-1', T0),
    );
    expect(cancelledDirect.order.status).toBe('CANCELLED');

    // Not found checks & edge cases (defaultId, mode-less listing, CAS conflicts, pre-recorded webhook id)
    await expect(service.bookOrder({ orderId: 'missing' }, userCtx('buyer-1'))).rejects.toThrow(
      /not found/,
    );
    await expect(
      service.syncWebhookStatus(
        { orderId: 'missing', webhookEventId: 'wh-miss', status: 'IN_PROGRESS' },
        workerCtx(),
      ),
    ).rejects.toThrow(/not found/);
    await expect(service.cancelOrder({ orderId: 'missing' }, userCtx('buyer-1'))).rejects.toThrow(
      /not found/,
    );

    store.listings.set('lst-nomode', {
      id: 'lst-nomode',
      sellerId: 'seller-1',
      status: 'ACTIVE',
    });
    const defaultPartnerSvc = new PartnerService({ repo: store.repo });
    const nomodeQuote = await defaultPartnerSvc.createQuote(
      {
        listingId: 'lst-nomode',
        requesterId: 'buyer-1',
        partnerType: 'VEHICLE_INSPECTION',
        partnerProviderKey: 'autocheck-kl',
        quoteTtlMinutes: 45,
      },
      { now: T0, actorId: 'buyer-1', actorStatus: 'ACTIVE' },
    );
    expect(nomodeQuote.order.id.length).toBeGreaterThan(10);

    const scheduledAt = new Date(T0.getTime() + 3_600_000);
    const slaDueAt = new Date(T0.getTime() + 5 * 3_600_000);
    const bookedNoMode = await defaultPartnerSvc.bookOrder(
      { orderId: nomodeQuote.order.id, scheduledAt, slaDueAt },
      { now: T0, actorId: 'buyer-1', actorStatus: 'ACTIVE' },
    );

    // Pre-populated processedWebhookEventIds on order row deduplicates & backfills webhook table
    store.orders.set(bookedNoMode.order.id, {
      ...bookedNoMode.order,
      status: 'IN_PROGRESS',
      processedWebhookEventIds: Object.freeze(['wh-on-row']),
    });
    const rowDedup = await defaultPartnerSvc.syncWebhookStatus(
      { orderId: bookedNoMode.order.id, webhookEventId: 'wh-on-row', status: 'IN_PROGRESS' },
      { now: T0, actorKind: 'SYSTEM_WORKER' },
    );
    expect(rowDedup.deduplicated).toBe(true);

    // Second IN_PROGRESS webhook with distinct event ID triggers machine-level no-op deduplication
    const secondProgress = await defaultPartnerSvc.syncWebhookStatus(
      {
        orderId: bookedNoMode.order.id,
        webhookEventId: 'wh-second-progress',
        status: 'IN_PROGRESS',
        externalOrderId: 'ext-nm-1',
      },
      { now: T0, actorKind: 'SYSTEM_WORKER' },
    );
    expect(secondProgress.deduplicated).toBe(true);

    // CAS conflict paths on PartnerService
    store.setForceCasFail(true);
    await expect(
      defaultPartnerSvc.cancelOrder({ orderId: bookedNoMode.order.id }, userCtx('buyer-1', T0)),
    ).rejects.toThrow(/Optimistic lock conflict/);
    await expect(
      defaultPartnerSvc.syncWebhookStatus(
        {
          orderId: bookedNoMode.order.id,
          webhookEventId: 'wh-cas-fail',
          status: 'COMPLETED',
          passed: false,
          externalOrderId: 'ext-nm-2',
        },
        workerCtx(T0),
      ),
    ).rejects.toThrow(/Optimistic lock conflict/);
    const skippedSla = await defaultPartnerSvc.detectSlaBreaches(
      undefined,
      workerCtx(new Date(T0.getTime() + 10 * 3_600_000)),
    );
    expect(skippedSla.breachedCount).toBe(0);
    store.setForceCasFail(false);

    // Dangling webhook event pointing to deleted order
    store.webhookEvents.set('wh-dangling', {
      webhookEventId: 'wh-dangling',
      orderId: 'deleted-order',
      status: 'IN_PROGRESS',
      processedAt: T0,
    });
    await expect(
      defaultPartnerSvc.syncWebhookStatus(
        { orderId: bookedNoMode.order.id, webhookEventId: 'wh-dangling', status: 'IN_PROGRESS' },
        workerCtx(T0),
      ),
    ).rejects.toThrow(/not found/);
  });
});
