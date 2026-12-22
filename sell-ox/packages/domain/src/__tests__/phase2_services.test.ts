import { describe, expect, it, vi } from 'vitest';
import type { PricePeersResult } from '@sellox/db';
import { isDomainError } from '../errors/DomainError.js';
import { computePayloadDigest } from '../guards/agentDigest.js';
import type { AgentActionSnapshot } from '../machines/agentActionMachine.js';
import type { BoostSnapshot } from '../machines/boostMachine.js';
import type { OfferSnapshot } from '../machines/offerMachine.js';
import type { MachineContext } from '../machines/types.js';
import {
  AgentActionService,
  type AgentActionRepository,
  type AgentActionTx,
} from '../services/agentActionService.js';
import {
  BoostService,
  calculateBoostExpiresAt,
  capPromotedListingsPerPage,
  getBoostPlanMetadata,
  getProTierUpgradeMetadata,
  type BoostListingContext,
  type BoostPaymentEventRecord,
  type BoostRepository,
  type BoostTx,
} from '../services/boostService.js';
import {
  assessFairPriceFromPeers,
  computeConfidenceScore,
  computeFairPriceVerdict,
  FAIR_PRICE_DEFAULT_WINDOW_DAYS,
  FairPriceService,
  formatInrAmount,
  formatPricePerUnitCue,
} from '../services/fairPriceService.js';
import {
  isUniqueAcceptedOfferConflict,
  OfferService,
  type OfferConversationContext,
  type OfferListingContext,
  type OfferRepository,
  type OfferTx,
} from '../services/offerService.js';

const NOW = new Date('2026-04-01T10:00:00.000Z');
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const OLD_ACCOUNT = new Date('2025-01-01T00:00:00.000Z');

function userCtx(
  userId: string,
  now: Date = NOW,
  overrides: Partial<NonNullable<MachineContext['actor']>> = {},
): MachineContext {
  return {
    now,
    actorId: userId,
    actor: {
      kind: 'USER',
      userId,
      role: 'USER',
      userStatus: 'ACTIVE',
      phoneVerified: true,
      isPro: false,
      accountCreatedAt: OLD_ACCOUNT,
      ...overrides,
    },
  };
}

function systemCtx(now: Date = NOW): MachineContext {
  return {
    now,
    actorId: 'system',
    actor: {
      kind: 'SYSTEM',
      systemId: 'scheduler',
    },
  };
}

function makeInMemoryOfferRepo(options: {
  listings?: OfferListingContext[];
  conversations?: OfferConversationContext[];
  offers?: OfferSnapshot[];
  onUpdateWithCas?: (
    offerId: string,
    expectedVersion: number,
    next: OfferSnapshot,
  ) => OfferSnapshot | null | Promise<OfferSnapshot | null>;
}) {
  const listings = new Map((options.listings ?? []).map((l) => [l.id, { ...l }]));
  const conversations = new Map((options.conversations ?? []).map((c) => [c.id, { ...c }]));
  const offers = new Map((options.offers ?? []).map((o) => [o.id, { ...o }]));
  const reservedListings: Array<{ listingId: string; offerId: string; now: Date }> = [];

  const tx: OfferTx = {
    async findListingForUpdate(listingId) {
      const l = listings.get(listingId);
      return l ? { ...l } : null;
    },
    async findConversationById(conversationId) {
      const c = conversations.get(conversationId);
      return c ? { ...c } : null;
    },
    async findOfferForUpdate(offerId) {
      const o = offers.get(offerId);
      return o ? { ...o } : null;
    },
    async findAcceptedOfferForListing(listingId) {
      for (const o of offers.values()) {
        if (o.listingId === listingId && o.status === 'ACCEPTED') {
          return { ...o };
        }
      }
      return null;
    },
    async createOffer(snapshot) {
      offers.set(snapshot.id, { ...snapshot });
      return { ...snapshot };
    },
    async updateOfferWithCas(offerId, expectedVersion, next) {
      if (options.onUpdateWithCas) {
        return options.onUpdateWithCas(offerId, expectedVersion, next);
      }
      const existing = offers.get(offerId);
      if (!existing || existing.version !== expectedVersion) {
        return null;
      }
      offers.set(offerId, { ...next });
      return { ...next };
    },
    async cancelCompetingPendingOffers(listingId, acceptedOfferId, now) {
      let count = 0;
      for (const [id, o] of offers.entries()) {
        if (o.listingId === listingId && o.id !== acceptedOfferId && o.status === 'PENDING') {
          offers.set(id, { ...o, status: 'DECLINED', respondedAt: now, version: o.version + 1 });
          count += 1;
        }
      }
      return count;
    },
    async reserveListing(listingId, offerId, now) {
      reservedListings.push({ listingId, offerId, now });
      const l = listings.get(listingId);
      if (l) {
        listings.set(listingId, { ...l, status: 'RESERVED' });
      }
    },
  };

  const repo: OfferRepository = {
    async runInTransaction(fn) {
      return fn(tx);
    },
  };

  return { repo, offers, listings, reservedListings };
}

describe('OfferService (P2-DOM-02)', () => {
  const baseListing: OfferListingContext = {
    id: 'listing-1',
    sellerId: 'seller-1',
    status: 'ACTIVE',
    priceInr: 100_000,
  };
  const baseConversation: OfferConversationContext = {
    id: 'conv-1',
    listingId: 'listing-1',
    buyerId: 'buyer-1',
    sellerId: 'seller-1',
  };

  it('creates an offer with submitOffer and blocks participant mismatch', async () => {
    const { repo, offers } = makeInMemoryOfferRepo({
      listings: [baseListing],
      conversations: [baseConversation],
    });
    const service = new OfferService({ repo, generateId: () => 'offer-1' });

    const created = await service.submitOffer(
      {
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 90_000,
        exchangeNote: 'Cash pickup today',
      },
      userCtx('buyer-1'),
    );

    expect(created.offer.id).toBe('offer-1');
    expect(created.offer.status).toBe('PENDING');
    expect(created.offer.round).toBe(1);
    expect(created.offer.amountInr).toBe(90_000);
    expect(offers.size).toBe(1);

    await expect(
      service.submitOffer(
        {
          listingId: 'listing-1',
          conversationId: 'conv-1',
          buyerId: 'buyer-other',
          amountInr: 90_000,
        },
        userCtx('buyer-other'),
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(
      service.submitOffer(
        {
          listingId: 'missing',
          conversationId: 'conv-1',
          buyerId: 'buyer-1',
          amountInr: 90_000,
        },
        userCtx('buyer-1'),
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('enforces strict turn-taking on counterOffer', async () => {
    let seq = 0;
    const { repo, offers } = makeInMemoryOfferRepo({
      listings: [baseListing],
      conversations: [baseConversation],
    });
    const service = new OfferService({
      repo,
      generateId: () => `offer-${++seq}`,
    });

    const initial = await service.submitOffer(
      {
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 80_000,
      },
      userCtx('buyer-1'),
    );

    // Same proposer (buyer) cannot counter their own offer.
    await expect(
      service.counterOffer(
        { offerId: initial.offer.id, amountInr: 85_000 },
        userCtx('buyer-1'),
      ),
    ).rejects.toMatchObject({ code: 'INVALID_STATE_TRANSITION' });

    // Seller counters -> round 2 proposed by seller.
    const sellerCounter = await service.counterOffer(
      { offerId: initial.offer.id, amountInr: 95_000 },
      userCtx('seller-1'),
    );
    expect(sellerCounter.offer.status).toBe('COUNTERED');
    expect(sellerCounter.counterOffer.round).toBe(2);
    expect(sellerCounter.counterOffer.proposerId).toBe('seller-1');
    expect(sellerCounter.counterOffer.parentOfferId).toBe(initial.offer.id);

    // Buyer counters back -> round 3 proposed by buyer.
    const buyerCounter = await service.counterOffer(
      { offerId: sellerCounter.counterOffer.id, amountInr: 92_000 },
      userCtx('buyer-1'),
    );
    expect(buyerCounter.counterOffer.round).toBe(3);
    expect(buyerCounter.counterOffer.proposerId).toBe('buyer-1');
    expect(offers.size).toBe(3);
  });

  it('accepts an offer, reserves listing, cancels competing offers, and rejects double-accept', async () => {
    const { repo, reservedListings, offers } = makeInMemoryOfferRepo({
      listings: [baseListing],
      conversations: [
        baseConversation,
        { id: 'conv-2', listingId: 'listing-1', buyerId: 'buyer-2', sellerId: 'seller-1' },
      ],
    });
    const service = new OfferService({ repo });

    const o1 = await service.submitOffer(
      {
        id: 'offer-1',
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 90_000,
      },
      userCtx('buyer-1'),
    );
    const o2 = await service.submitOffer(
      {
        id: 'offer-2',
        listingId: 'listing-1',
        conversationId: 'conv-2',
        buyerId: 'buyer-2',
        amountInr: 95_000,
      },
      userCtx('buyer-2'),
    );

    const accepted = await service.acceptOffer(
      { offerId: o1.offer.id, expectedVersion: 1 },
      userCtx('seller-1'),
    );
    expect(accepted.offer.status).toBe('ACCEPTED');
    expect(accepted.listingReserved).toBe(true);
    expect(accepted.cancelledCompetingOffers).toBe(1);
    expect(reservedListings).toHaveLength(1);
    expect(offers.get(o2.offer.id)?.status).toBe('DECLINED');

    // Second accept on same listing hits existing accepted check -> CONFLICT.
    await expect(
      service.acceptOffer({ offerId: o2.offer.id }, userCtx('seller-1')),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      messageKey: 'errors.offer_already_accepted',
    });
  });

  it('maps uq_offers_one_accepted_per_listing unique constraint errors to DomainError.conflict', async () => {
    const prismaError = Object.assign(new Error('Unique constraint failed'), {
      code: 'P2002',
      meta: { constraint: 'uq_offers_one_accepted_per_listing' },
    });
    const pgError = Object.assign(
      new Error('duplicate key value violates unique constraint "uq_offers_one_accepted_per_listing"'),
      { code: '23505' },
    );

    for (const dbErr of [prismaError, pgError]) {
      const { repo } = makeInMemoryOfferRepo({
        listings: [baseListing],
        conversations: [baseConversation],
        offers: [
          {
            id: 'offer-race',
            listingId: 'listing-1',
            conversationId: 'conv-1',
            buyerId: 'buyer-1',
            sellerId: 'seller-1',
            proposerId: 'buyer-1',
            parentOfferId: null,
            amountInr: 90_000,
            exchangeNote: null,
            status: 'PENDING',
            round: 1,
            expiresAt: new Date(NOW.getTime() + 48 * MS_PER_HOUR),
            respondedAt: null,
            version: 1,
          },
        ],
        onUpdateWithCas: async () => {
          throw dbErr;
        },
      });
      const service = new OfferService({ repo });

      let caught: unknown;
      try {
        await service.acceptOffer({ offerId: 'offer-race' }, userCtx('seller-1'));
      } catch (err) {
        caught = err;
      }
      expect(isDomainError(caught)).toBe(true);
      if (isDomainError(caught)) {
        expect(caught.code).toBe('CONFLICT');
        expect(caught.messageKey).toBe('errors.offer_already_accepted');
      }
    }

    expect(isUniqueAcceptedOfferConflict(null)).toBe(false);
    expect(isUniqueAcceptedOfferConflict({ code: 'P2002', message: 'unrelated user email' })).toBe(
      false,
    );
    expect(
      isUniqueAcceptedOfferConflict({
        meta: { target: ['uq_offers_one_accepted_per_listing'] },
      }),
    ).toBe(true);
    expect(
      isUniqueAcceptedOfferConflict({ code: '23505', message: 'duplicate key on offer_id' }),
    ).toBe(true);
  });

  it('supports decline, withdraw, expire, and version conflict detection', async () => {
    const { repo } = makeInMemoryOfferRepo({
      listings: [baseListing],
      conversations: [baseConversation],
    });
    const service = new OfferService({ repo });

    await service.submitOffer(
      {
        id: 'offer-d',
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 80_000,
      },
      userCtx('buyer-1'),
    );
    const declined = await service.declineOffer({ offerId: 'offer-d' }, userCtx('seller-1'));
    expect(declined.offer.status).toBe('DECLINED');

    await service.submitOffer(
      {
        id: 'offer-w',
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 82_000,
      },
      userCtx('buyer-1'),
    );
    await expect(
      service.withdrawOffer({ offerId: 'offer-w', expectedVersion: 99 }, userCtx('buyer-1')),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    const withdrawn = await service.withdrawOffer({ offerId: 'offer-w' }, userCtx('buyer-1'));
    expect(withdrawn.offer.status).toBe('WITHDRAWN');

    await service.submitOffer(
      {
        id: 'offer-e',
        listingId: 'listing-1',
        conversationId: 'conv-1',
        buyerId: 'buyer-1',
        amountInr: 84_000,
      },
      userCtx('buyer-1'),
    );
    const expired = await service.expireOffer(
      { offerId: 'offer-e' },
      systemCtx(new Date(NOW.getTime() + 49 * MS_PER_HOUR)),
    );
    expect(expired.offer.status).toBe('EXPIRED');
  });
});

function makeInMemoryAgentActionRepo(options: {
  actions?: AgentActionSnapshot[];
  failCasOnce?: boolean;
} = {}) {
  const actions = new Map((options.actions ?? []).map((a) => [a.id, { ...a }]));
  let failNextCas = options.failCasOnce ?? false;

  const tx: AgentActionTx = {
    async findActionForUpdate(actionId) {
      const a = actions.get(actionId);
      return a ? { ...a, payload: { ...a.payload } } : null;
    },
    async createAction(snapshot) {
      actions.set(snapshot.id, { ...snapshot, payload: { ...snapshot.payload } });
      return { ...snapshot };
    },
    async updateActionWithCas(actionId, expectedVersion, next) {
      if (failNextCas) {
        failNextCas = false;
        return null;
      }
      const existing = actions.get(actionId);
      if (!existing || existing.version !== expectedVersion) {
        return null;
      }
      actions.set(actionId, { ...next, payload: { ...next.payload } });
      return { ...next };
    },
  };

  const repo: AgentActionRepository = {
    async runInTransaction(fn) {
      return fn(tx);
    },
  };

  return { repo, actions };
}

describe('AgentActionService (P2-DOM-02)', () => {
  it('executes CAS PENDING -> EXECUTING -> EXECUTED lifecycle with executeAction callback', async () => {
    const { repo, actions } = makeInMemoryAgentActionRepo();
    const observedStatuses: string[] = [];
    const service = new AgentActionService({
      repo,
      executeAction: async (action) => {
        observedStatuses.push(action.status);
      },
    });

    const proposed = await service.proposeAction(
      {
        id: 'act-1',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { title: 'Civic 2020', priceInr: 1_200_000 },
        editableFields: ['title', 'priceInr'],
      },
      userCtx('user-1'),
    );
    expect(proposed.action.status).toBe('PENDING');

    const result = await service.approveAndExecute(
      { actionId: 'act-1', expectedDigest: proposed.action.payloadDigest },
      userCtx('user-1'),
    );
    expect(observedStatuses).toEqual(['EXECUTING']);
    expect(result.action.status).toBe('EXECUTED');
    expect(result.action.version).toBe(3);
    expect(actions.get('act-1')?.status).toBe('EXECUTED');
  });

  it('persists FAILED and throws DomainError.conflict on SHA-256 payloadDigest mismatch', async () => {
    const { repo, actions } = makeInMemoryAgentActionRepo();
    const executeSpy = vi.fn(async () => {});
    const service = new AgentActionService({ repo, executeAction: executeSpy });

    await service.proposeAction(
      {
        id: 'act-mismatch',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { title: 'Approved Title', priceInr: 50_000 },
      },
      userCtx('user-1'),
    );

    let caught: unknown;
    try {
      await service.approveAndExecute(
        { actionId: 'act-mismatch', expectedDigest: '0'.repeat(64) },
        userCtx('user-1'),
      );
    } catch (err) {
      caught = err;
    }

    expect(isDomainError(caught)).toBe(true);
    if (isDomainError(caught)) {
      expect(caught.code).toBe('CONFLICT');
    }
    expect(executeSpy).not.toHaveBeenCalled();
    expect(actions.get('act-mismatch')?.status).toBe('FAILED');
  });

  it('recomputes payloadDigest on editablePatch before executing and validates original digest', async () => {
    const { repo, actions } = makeInMemoryAgentActionRepo();
    const service = new AgentActionService({ repo });

    const proposed = await service.proposeAction(
      {
        id: 'act-edit',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { title: 'Old Title', priceInr: 50_000 },
        editableFields: ['title', 'priceInr'],
      },
      userCtx('user-1'),
    );

    // Mismatched expectedDigest with editablePatch rejects before modifying action.
    await expect(
      service.approveAndExecute(
        {
          actionId: 'act-edit',
          expectedDigest: 'f'.repeat(64),
          editablePatch: { priceInr: 45_000 },
        },
        userCtx('user-1'),
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    const expectedNewDigest = computePayloadDigest({ title: 'New Title', priceInr: 45_000 });
    const executing = await service.approveAndExecute(
      {
        actionId: 'act-edit',
        expectedDigest: proposed.action.payloadDigest,
        editablePatch: { title: 'New Title', priceInr: 45_000 },
      },
      userCtx('user-1'),
    );

    expect(executing.action.status).toBe('EXECUTING');
    expect(executing.action.payloadDigest).toBe(expectedNewDigest);
    expect(executing.action.payload).toEqual({ title: 'New Title', priceInr: 45_000 });

    const completed = await service.completeAction({ actionId: 'act-edit' }, userCtx('user-1'));
    expect(completed.action.status).toBe('EXECUTED');
    expect(actions.get('act-edit')?.status).toBe('EXECUTED');
  });

  it('marks action FAILED when executeAction callback throws', async () => {
    const { repo, actions } = makeInMemoryAgentActionRepo();
    const service = new AgentActionService({
      repo,
      executeAction: async () => {
        throw new Error('DOWNSTREAM_TIMEOUT');
      },
    });

    const proposed = await service.proposeAction(
      {
        id: 'act-fail',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { priceInr: 1000 },
      },
      userCtx('user-1'),
    );

    await expect(
      service.approveAndExecute(
        { actionId: 'act-fail', expectedDigest: proposed.action.payloadDigest },
        userCtx('user-1'),
      ),
    ).rejects.toThrow('DOWNSTREAM_TIMEOUT');

    expect(actions.get('act-fail')?.status).toBe('FAILED');
  });

  it('supports editEditableFields, rejectAction, and expireAction', async () => {
    const { repo } = makeInMemoryAgentActionRepo();
    const service = new AgentActionService({ repo });

    const p1 = await service.proposeAction(
      {
        id: 'act-rej',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { title: 'Item', priceInr: 1000 },
        editableFields: ['title'],
      },
      userCtx('user-1'),
    );
    const edited = await service.editEditableFields(
      { actionId: 'act-rej', patch: { title: 'Updated' }, expectedVersion: p1.action.version },
      userCtx('user-1'),
    );
    expect(edited.action.payloadDigest).toBe(
      computePayloadDigest({ title: 'Updated', priceInr: 1000 }),
    );
    const rejected = await service.rejectAction({ actionId: 'act-rej' }, userCtx('user-1'));
    expect(rejected.action.status).toBe('REJECTED');

    await service.proposeAction(
      {
        id: 'act-exp',
        userId: 'user-1',
        kind: 'LISTING_PUBLISH',
        payload: { title: 'Item' },
      },
      userCtx('user-1'),
    );
    const expired = await service.expireAction(
      { actionId: 'act-exp' },
      systemCtx(new Date(NOW.getTime() + 25 * MS_PER_HOUR)),
    );
    expect(expired.action.status).toBe('EXPIRED');
  });
});

function makePeerStats(overrides: Partial<PricePeersResult> = {}): PricePeersResult {
  return {
    modeKey: 'real_estate',
    categoryKey: 'apartment',
    verdict: 'FAIR',
    insufficientSample: false,
    peerCount: 12,
    windowDays: 90,
    p25Inr: 4_000_000,
    medianInr: 5_000_000,
    p75Inr: 6_000_000,
    iqrInr: 2_000_000,
    minInr: 3_500_000,
    maxInr: 7_200_000,
    peers: [],
    ...overrides,
  };
}

describe('FairPriceService (P2-DOM-02)', () => {
  it('classifies GOOD, FAIR, HIGH verdicts with IQR range, delta %, confidence, and price-per-unit cue', async () => {
    const provider = {
      queryPricePeers: vi.fn(async () => makePeerStats()),
    };
    const service = new FairPriceService(provider);

    const good = await service.evaluate({
      modeKey: 'real_estate',
      categoryKey: 'apartment',
      targetPriceInr: 3_800_000,
      areaSqft: 1000,
    });
    expect(provider.queryPricePeers).toHaveBeenCalledWith(
      expect.objectContaining({ windowDays: FAIR_PRICE_DEFAULT_WINDOW_DAYS }),
    );
    expect(good.verdict).toBe('GOOD');
    expect(good.insufficientSample).toBe(false);
    expect(good.range).toEqual({
      p25Inr: 4_000_000,
      medianInr: 5_000_000,
      p75Inr: 6_000_000,
      iqrInr: 2_000_000,
      minInr: 3_500_000,
      maxInr: 7_200_000,
    });
    expect(good.deltaFromMedianPct).toBe(-24);
    expect(good.confidenceScore).toBeGreaterThan(0);
    expect(good.confidenceScore).toBeLessThanOrEqual(1);
    expect(good.pricePerUnit?.unit).toBe('sqft');
    expect(good.pricePerUnit?.valueInr).toBe(3800);

    const fair = await service.evaluate({
      modeKey: 'real_estate',
      categoryKey: 'apartment',
      targetPriceInr: 5_500_000,
    });
    expect(fair.verdict).toBe('FAIR');
    expect(fair.deltaFromMedianPct).toBe(10);

    const high = await service.evaluate({
      modeKey: 'real_estate',
      categoryKey: 'apartment',
      targetPriceInr: 6_500_000,
    });
    expect(high.verdict).toBe('HIGH');
    expect(high.deltaFromMedianPct).toBe(30);
  });

  it('returns UNKNOWN with null range and 0 confidence when fewer than 5 peers exist', async () => {
    const provider = {
      queryPricePeers: vi.fn(async () =>
        makePeerStats({
          peerCount: 4,
          insufficientSample: false,
          verdict: 'GOOD',
        }),
      ),
    };
    const service = new FairPriceService(provider);

    const res = await service.evaluate({
      modeKey: 'motors',
      categoryKey: 'car',
      targetPriceInr: 400_000,
      odometerKm: 40_000,
    });
    expect(res.verdict).toBe('UNKNOWN');
    expect(res.insufficientSample).toBe(true);
    expect(res.range).toBeNull();
    expect(res.confidenceScore).toBe(0);
    expect(res.deltaFromMedianPct).toBeNull();
    expect(res.pricePerUnit?.unit).toBe('km');
  });

  it('covers pure helpers for verdict, confidence, INR formatting, and price-per-unit cues', () => {
    expect(computeFairPriceVerdict(100, 4, 90, 120)).toBe('UNKNOWN');
    expect(computeFairPriceVerdict(90, 5, 90, 120)).toBe('GOOD');
    expect(computeFairPriceVerdict(120, 5, 90, 120)).toBe('FAIR');
    expect(computeFairPriceVerdict(121, 5, 90, 120)).toBe('HIGH');

    expect(computeConfidenceScore(4, 100, 150, 200)).toBe(0);
    const tight = computeConfidenceScore(25, 95, 100, 105);
    const wide = computeConfidenceScore(25, 50, 100, 250);
    expect(tight).toBeGreaterThan(wide);

    expect(formatInrAmount(125000)).toContain('₹');
    expect(formatPricePerUnitCue(500_000, { areaCent: 5 })?.unit).toBe('cent');
    expect(formatPricePerUnitCue(500_000, { areaAcre: 2 })?.unit).toBe('acre');
    expect(formatPricePerUnitCue(500_000, { odometerKm: 25_000 })?.unit).toBe('km');
    expect(formatPricePerUnitCue(500_000, { unitCount: 10, unitLabel: 'bag' })?.formatted).toMatch(
      /\/bag$/,
    );
    expect(formatPricePerUnitCue(500_000, {})).toBeNull();

    const fromMedian = assessFairPriceFromPeers(makePeerStats({ verdict: 'FAIR' }), {
      unitHints: { areaSqft: 1000 },
    });
    expect(fromMedian.verdict).toBe('FAIR');
    expect(fromMedian.pricePerUnit?.valueInr).toBe(5000);
  });
});

function makeInMemoryBoostRepo(options: {
  listings?: BoostListingContext[];
  boosts?: BoostSnapshot[];
} = {}) {
  const listings = new Map((options.listings ?? []).map((l) => [l.id, { ...l }]));
  const boosts = new Map((options.boosts ?? []).map((b) => [b.id, { ...b }]));
  const events = new Map<string, BoostPaymentEventRecord>();
  const appliedBoosts: Array<{ listingId: string; boostId: string; boostedUntil: Date }> = [];
  const clearedBoosts: Array<{ listingId: string; boostId: string }> = [];

  const tx: BoostTx = {
    async findListingContext(listingId) {
      const l = listings.get(listingId);
      return l ? { ...l } : null;
    },
    async findBoostForUpdate(boostId) {
      const b = boosts.get(boostId);
      return b ? { ...b } : null;
    },
    async findProcessedPaymentEvent(providerEventId) {
      const e = events.get(providerEventId);
      return e ? { ...e } : null;
    },
    async recordPaymentEvent(record) {
      events.set(record.providerEventId, { ...record });
    },
    async createBoost(snapshot) {
      boosts.set(snapshot.id, { ...snapshot });
      return { ...snapshot };
    },
    async updateBoostWithCas(boostId, expectedVersion, next) {
      const existing = boosts.get(boostId);
      if (!existing || existing.version !== expectedVersion) {
        return null;
      }
      boosts.set(boostId, { ...next });
      return { ...next };
    },
    async applyListingBoost(listingId, boostId, _plan, boostedUntil) {
      appliedBoosts.push({ listingId, boostId, boostedUntil });
    },
    async clearListingBoost(listingId, boostId) {
      clearedBoosts.push({ listingId, boostId });
    },
  };

  const repo: BoostRepository = {
    async runInTransaction(fn) {
      return fn(tx);
    },
  };

  return { repo, boosts, events, appliedBoosts, clearedBoosts };
}

describe('BoostService (P2-DOM-02)', () => {
  const listing: BoostListingContext = {
    id: 'listing-1',
    sellerId: 'seller-1',
    status: 'ACTIVE',
  };

  it('activates boosts idempotently via providerEventId and computes BOOST_3D/BOOST_7D/TOP_7D durations', async () => {
    const { repo, appliedBoosts, events } = makeInMemoryBoostRepo({ listings: [listing] });
    const service = new BoostService({ repo });

    for (const [plan, expectedDays, boostId, evtId] of [
      ['BOOST_3D', 3, 'b-3d', 'evt-3d'],
      ['BOOST_7D', 7, 'b-7d', 'evt-7d'],
      ['TOP_7D', 7, 'b-top', 'evt-top'],
    ] as const) {
      expect(getBoostPlanMetadata(plan).durationDays).toBe(expectedDays);
      expect(calculateBoostExpiresAt(plan, NOW).getTime() - NOW.getTime()).toBe(
        expectedDays * MS_PER_DAY,
      );

      await service.createOrder(
        { id: boostId, listingId: 'listing-1', userId: 'seller-1', plan, priceInr: 299 },
        userCtx('seller-1'),
      );

      const first = await service.activateFromWebhook(
        { boostId, providerEventId: evtId, currentPromotedCountOnPage: 1 },
        systemCtx(),
      );
      expect(first.deduplicated).toBe(false);
      expect(first.boost.status).toBe('ACTIVE');
      expect(first.boost.expiresAt!.getTime() - NOW.getTime()).toBe(expectedDays * MS_PER_DAY);

      // Duplicate webhook delivery is a clean no-op.
      const dup = await service.activateFromWebhook(
        { boostId, providerEventId: evtId },
        systemCtx(),
      );
      expect(dup.deduplicated).toBe(true);
      expect(dup.events).toHaveLength(0);
      expect(dup.effects).toHaveLength(0);
    }

    expect(appliedBoosts).toHaveLength(3);
    expect(events.size).toBe(3);
  });

  it('enforces <= 2 promoted listings per page cap and rejects blank providerEventId', async () => {
    const items = [
      { id: '1', promoted: true },
      { id: '2', promoted: false },
      { id: '3', promoted: true },
      { id: '4', promoted: true },
      { id: '5', promoted: false },
      { id: '6', promoted: true },
    ];
    const capped = capPromotedListingsPerPage(items, (i) => i.promoted);
    expect(capped.map((i) => i.id)).toEqual(['1', '2', '3', '5']);

    const { repo } = makeInMemoryBoostRepo({ listings: [listing] });
    const service = new BoostService({ repo });
    await service.createOrder(
      { id: 'b-cap', listingId: 'listing-1', userId: 'seller-1', plan: 'BOOST_3D', priceInr: 199 },
      userCtx('seller-1'),
    );

    await expect(
      service.activateFromWebhook({ boostId: 'b-cap', providerEventId: '   ' }, systemCtx()),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(
      service.activateFromWebhook(
        { boostId: 'b-cap', providerEventId: 'evt-cap', currentPromotedCountOnPage: 2 },
        systemCtx(),
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('supports ownership check, failPayment, expireBoost, terminateBoost, and Pro tier metadata', async () => {
    expect(getProTierUpgradeMetadata('PRO_MONTHLY').durationDays).toBe(30);
    expect(getProTierUpgradeMetadata('PRO_ANNUAL').durationDays).toBe(365);

    const { repo, clearedBoosts } = makeInMemoryBoostRepo({ listings: [listing] });
    const service = new BoostService({ repo });

    await expect(
      service.createOrder(
        { listingId: 'listing-1', userId: 'other-user', plan: 'BOOST_3D', priceInr: 199 },
        userCtx('other-user'),
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await service.createOrder(
      { id: 'b-fail', listingId: 'listing-1', userId: 'seller-1', plan: 'BOOST_3D', priceInr: 199 },
      userCtx('seller-1'),
    );
    const failed = await service.failPayment(
      { boostId: 'b-fail', reason: 'card_declined' },
      systemCtx(),
    );
    expect(failed.boost.status).toBe('FAILED');

    await service.createOrder(
      { id: 'b-exp', listingId: 'listing-1', userId: 'seller-1', plan: 'BOOST_3D', priceInr: 199 },
      userCtx('seller-1'),
    );
    await service.activateFromWebhook(
      { boostId: 'b-exp', providerEventId: 'evt-exp' },
      systemCtx(),
    );
    const expired = await service.expireBoost(
      { boostId: 'b-exp' },
      systemCtx(new Date(NOW.getTime() + 4 * MS_PER_DAY)),
    );
    expect(expired.boost.status).toBe('EXPIRED');

    await service.createOrder(
      { id: 'b-term', listingId: 'listing-1', userId: 'seller-1', plan: 'TOP_7D', priceInr: 499 },
      userCtx('seller-1'),
    );
    await service.activateFromWebhook(
      { boostId: 'b-term', providerEventId: 'evt-term' },
      systemCtx(),
    );
    const terminated = await service.terminateBoost(
      { boostId: 'b-term', reason: 'moderation_takedown', refund: true },
      userCtx('mod-1', NOW, { role: 'MODERATOR' }),
    );
    expect(terminated.boost.status).toBe('TERMINATED');
    expect(clearedBoosts.length).toBeGreaterThanOrEqual(1);
  });
});
