import { describe, expect, it } from 'vitest';
import { DomainError, isDomainError } from '../errors/DomainError.js';
import {
  assertChatMessageRateAllowed,
  assertNewAccountChatInitiationAllowed,
  cascadeBlockAcrossConversations,
  isValidDealStageTransition,
  startConversation,
  transitionConversation,
  type ConversationCommand,
  type ConversationSnapshot,
  type StartConversationInput,
} from '../machines/conversationMachine.js';
import {
  assertSavedSearchQuotaAvailable,
  assertValidSavedSearchArea,
  assertValidSavedSearchPolygon,
  computeNextIstDigestAt,
  createSavedSearch,
  createWatch,
  deriveSavedSearchState,
  doesNotificationBypassQuietHours,
  evaluateQuietHoursPushSchedule,
  evaluateWatchPriceDrop,
  resolveSavedSearchLimit,
  transitionSavedSearch,
  type GeoJsonPolygonArea,
  type SavedSearchCommand,
  type SavedSearchSnapshot,
  type WatchSnapshot,
} from '../machines/alertMachine.js';
import {
  initiateVerification,
  isVerificationExpired,
  transitionVerification,
  VERIFICATION_TRUST_BONUS,
  type InitiateVerificationInput,
  type VerificationSnapshot,
} from '../machines/verificationMachine.js';
import {
  APPEALABLE_MODERATION_ACTIONS,
  computeAggregateRiskScore,
  computeReporterWeight,
  evaluateReportSubmission,
  executeModerationAction,
  recordRiskSignalAndEvaluateQuarantine,
  submitModerationAppeal,
  submitReport,
  transitionModerationAppeal,
  transitionReport,
  type ModerationAppealSnapshot,
  type ReportSnapshot,
  type SubmitReportInput,
} from '../machines/moderationMachine.js';
import type { MachineContext } from '../machines/types.js';

const convNow = new Date('2026-03-01T12:00:00.000Z');
const convOld = new Date('2025-01-01T00:00:00.000Z');

function convUserCtx(
  userId: string,
  extra: Partial<NonNullable<MachineContext['actor']>> = {},
  requestId?: string,
): MachineContext {
  return {
    now: convNow,
    ...(requestId !== undefined ? { requestId } : {}),
    actor: {
      kind: 'USER',
      userId,
      userStatus: 'ACTIVE',
      phoneVerified: true,
      accountCreatedAt: convOld,
      ...extra,
    },
  };
}

const convSystemCtx: MachineContext = { now: convNow };

function convSnap(over: Partial<ConversationSnapshot> = {}): ConversationSnapshot {
  return {
    id: 'c1',
    listingId: 'l1',
    buyerId: 'buyer',
    sellerId: 'seller',
    status: 'OPEN',
    dealStage: 'ENQUIRY',
    buyerArchived: false,
    sellerArchived: false,
    buyerMuted: false,
    sellerMuted: false,
    buyerUnreadCount: 0,
    sellerUnreadCount: 0,
    buyerLastReadAt: null,
    sellerLastReadAt: null,
    lastMessageId: null,
    lastMessageAt: null,
    phoneRevealedToBuyer: true,
    exactLocationRevealedToBuyer: true,
    blockedByUserIds: [],
    createdAt: convOld,
    version: 3,
    ...over,
  };
}

function convStartInput(over: Partial<StartConversationInput> = {}): StartConversationInput {
  return {
    id: 'c1',
    listingId: 'l1',
    listingSellerId: 'seller',
    listingStatus: 'ACTIVE',
    buyerId: 'buyer',
    ...over,
  };
}

function convSend(over: Partial<Extract<ConversationCommand, { type: 'SEND_MESSAGE' }>> = {}): ConversationCommand {
  return { type: 'SEND_MESSAGE', messageId: 'm1', body: ' hello ', listingStatus: 'ACTIVE', ...over };
}

function convCode(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    return (e as { code?: string }).code;
  }
  return undefined;
}

describe('conversationMachine guards', () => {
  it('validates deal stage transitions', () => {
    expect(isValidDealStageTransition('ENQUIRY', 'ENQUIRY')).toBe(true);
    expect(isValidDealStageTransition('ENQUIRY', 'NEGOTIATING')).toBe(true);
    expect(isValidDealStageTransition('ENQUIRY', 'AGREED')).toBe(false);
    expect(isValidDealStageTransition('COMPLETED', 'CANCELLED')).toBe(false);
    expect(isValidDealStageTransition('CANCELLED', 'NEGOTIATING')).toBe(true);
  });

  it('rate-limits chat messages at 60/min', () => {
    expect(() => assertChatMessageRateAllowed(59)).not.toThrow();
    expect(convCode(() => assertChatMessageRateAllowed(60))).toBe('RATE_LIMITED');
  });

  it('caps new-account chat initiation', () => {
    const recent = new Date(convNow.getTime() - 86_400_000);
    expect(() => assertNewAccountChatInitiationAllowed({ now: convNow })).not.toThrow();
    expect(() =>
      assertNewAccountChatInitiationAllowed({ now: convNow, accountCreatedAt: recent }),
    ).not.toThrow();
    expect(() =>
      assertNewAccountChatInitiationAllowed({ now: convNow, newChatsStartedToday: 99 }),
    ).not.toThrow();
    expect(() =>
      assertNewAccountChatInitiationAllowed({
        now: convNow,
        accountCreatedAt: recent,
        newChatsStartedToday: 19,
      }),
    ).not.toThrow();
    expect(
      convCode(() =>
        assertNewAccountChatInitiationAllowed({
          now: convNow,
          accountCreatedAt: recent,
          newChatsStartedToday: 20,
        }),
      ),
    ).toBe('QUOTA_EXCEEDED');
    expect(() =>
      assertNewAccountChatInitiationAllowed({
        now: convNow,
        accountCreatedAt: convOld,
        newChatsStartedToday: 500,
      }),
    ).not.toThrow();
    expect(convCode(() => assertNewAccountChatInitiationAllowed({ now: new Date('x') }))).toBe(
      'VALIDATION_ERROR',
    );
  });
});

describe('startConversation', () => {
  it('creates an OPEN ENQUIRY conversation without message', () => {
    const r = startConversation(convStartInput(), convUserCtx('buyer', {}, 'req1'));
    expect(r.state.status).toBe('OPEN');
    expect(r.state.dealStage).toBe('ENQUIRY');
    expect(r.state.version).toBe(1);
    expect(r.state.lastMessageId).toBeNull();
    expect(r.state.sellerUnreadCount).toBe(0);
    expect(r.events).toHaveLength(1);
    expect(r.events[0]?.type).toBe('ConversationStarted');
    expect(r.events[0]?.requestId).toBe('req1');
    expect(r.effects.map((e) => e.kind)).toEqual([
      'INCREMENT_LISTING_CHATS_COUNT',
      'EMIT_SOCKET_CONVERSATION_UPDATED',
    ]);
  });

  it('works on RESERVED listings and without optional actor created date', () => {
    const r = startConversation(
      convStartInput({ listingStatus: 'RESERVED', newChatsStartedToday: 50 }),
      convUserCtx('buyer', { accountCreatedAt: undefined }),
    );
    expect(r.state.status).toBe('OPEN');
    expect(r.events[0]?.requestId).toBeUndefined();
  });

  it('includes initial text message effects', () => {
    const r = startConversation(
      convStartInput({
        initialMessage: { messageId: 'm1', body: '  hi  ', messagesSentInLastMinute: 1 },
      }),
      convUserCtx('buyer', {}, 'r'),
    );
    expect(r.state.lastMessageId).toBe('m1');
    expect(r.state.lastMessageAt).toEqual(convNow);
    expect(r.state.sellerUnreadCount).toBe(1);
    expect(r.events.map((e) => e.type)).toEqual(['ConversationStarted', 'MessageSent']);
    const insert = r.effects.find((e) => e.kind === 'INSERT_MESSAGE');
    expect(insert).toMatchObject({ body: 'hi', messageKind: 'TEXT', senderId: 'buyer' });
    expect(insert).not.toHaveProperty('mediaId');
    expect(r.effects.map((e) => e.kind)).toContain('ENQUEUE_NOTIFICATION');
  });

  it('includes initial image message with mediaId', () => {
    const r = startConversation(
      convStartInput({
        initialMessage: { messageId: 'm1', body: '', kind: 'IMAGE', mediaId: 'media1' },
      }),
      convUserCtx('buyer'),
    );
    expect(r.effects.find((e) => e.kind === 'INSERT_MESSAGE')).toMatchObject({
      mediaId: 'media1',
      messageKind: 'IMAGE',
    });
  });

  it('rejects invalid starts', () => {
    expect(convCode(() => startConversation(convStartInput(), { now: new Date('x') }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(convCode(() => startConversation(convStartInput(), convUserCtx('other')))).toBe(
      'FORBIDDEN',
    );
    expect(
      convCode(() =>
        startConversation(convStartInput(), convUserCtx('buyer', { phoneVerified: false })),
      ),
    ).toBe('FORBIDDEN');
    expect(
      convCode(() =>
        startConversation(convStartInput({ listingSellerId: 'buyer' }), convUserCtx('buyer')),
      ),
    ).toBe('FORBIDDEN');
    expect(
      convCode(() =>
        startConversation(
          convStartInput({ hasActiveBlockEitherDirection: true }),
          convUserCtx('buyer'),
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      convCode(() =>
        startConversation(convStartInput({ listingStatus: 'SOLD' }), convUserCtx('buyer')),
      ),
    ).toBe('CONFLICT');
    expect(
      convCode(() =>
        startConversation(
          convStartInput({ newChatsStartedToday: 20 }),
          convUserCtx('buyer', { accountCreatedAt: new Date(convNow.getTime() - 1000) }),
        ),
      ),
    ).toBe('QUOTA_EXCEEDED');
    expect(
      convCode(() =>
        startConversation(
          convStartInput({
            initialMessage: { messageId: 'm', body: 'x', messagesSentInLastMinute: 60 },
          }),
          convUserCtx('buyer'),
        ),
      ),
    ).toBe('RATE_LIMITED');
    expect(
      convCode(() =>
        startConversation(
          convStartInput({ initialMessage: { messageId: 'm', body: 'x', kind: 'IMAGE' } }),
          convUserCtx('buyer'),
        ),
      ),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('transitionConversation SEND_MESSAGE', () => {
  it('buyer sends: increments seller unread, notifies seller, reopens', () => {
    const r = transitionConversation(
      convSnap({ status: 'ARCHIVED', buyerArchived: true, sellerArchived: true }),
      convSend({ messagesSentInLastMinute: 0 }),
      convUserCtx('buyer', {}, 'rq'),
    );
    expect(r.state.status).toBe('OPEN');
    expect(r.state.buyerArchived).toBe(false);
    expect(r.state.sellerArchived).toBe(false);
    expect(r.state.sellerUnreadCount).toBe(1);
    expect(r.state.buyerUnreadCount).toBe(0);
    expect(r.state.lastMessageId).toBe('m1');
    expect(r.state.version).toBe(4);
    expect(r.events[0]?.requestId).toBe('rq');
    expect(r.effects.at(-1)).toMatchObject({ kind: 'ENQUEUE_NOTIFICATION', userId: 'seller' });
    expect(r.effects[0]).toMatchObject({ body: 'hello' });
  });

  it('seller sends: increments buyer unread; muted recipient skips notification', () => {
    const r = transitionConversation(
      convSnap({ buyerMuted: true }),
      convSend({ mediaId: 'mm', messageKind: 'IMAGE' }),
      convUserCtx('seller'),
    );
    expect(r.state.buyerUnreadCount).toBe(1);
    expect(r.state.sellerUnreadCount).toBe(0);
    expect(r.effects.map((e) => e.kind)).not.toContain('ENQUEUE_NOTIFICATION');
    expect(r.effects[0]).toMatchObject({ mediaId: 'mm' });
    expect(r.events[0]?.requestId).toBeUndefined();
  });

  it('allows SOLD listing and trims image captions', () => {
    const r = transitionConversation(
      convSnap(),
      convSend({ listingStatus: 'SOLD', messageKind: 'IMAGE', mediaId: 'm', body: ' cap ' }),
      convUserCtx('buyer'),
    );
    expect(r.effects[0]).toMatchObject({ body: 'cap' });
  });

  it('rejects invalid sends', () => {
    const buyer = convUserCtx('buyer');
    const run = (c: ConversationSnapshot, cmd: ConversationCommand, ctx = buyer) =>
      convCode(() => transitionConversation(c, cmd, ctx));
    expect(run(convSnap(), convSend(), { now: new Date('x') })).toBe('VALIDATION_ERROR');
    expect(run(convSnap(), convSend(), convUserCtx('stranger'))).toBe('FORBIDDEN');
    expect(run(convSnap(), convSend(), convSystemCtx)).toBe('FORBIDDEN');
    expect(run(convSnap(), convSend(), convUserCtx('buyer', { phoneVerified: false }))).toBe(
      'FORBIDDEN',
    );
    expect(run(convSnap({ status: 'BLOCKED' }), convSend())).toBe('FORBIDDEN');
    expect(run(convSnap({ blockedByUserIds: ['seller'] }), convSend())).toBe('FORBIDDEN');
    expect(run(convSnap(), convSend({ hasExternalBlockEitherDirection: true }))).toBe('FORBIDDEN');
    expect(run(convSnap(), convSend({ listingStatus: 'REMOVED' }))).toBe('INVALID_STATE_TRANSITION');
    expect(run(convSnap(), convSend({ messagesSentInLastMinute: 60 }))).toBe('RATE_LIMITED');
    expect(run(convSnap(), convSend({ body: '   ' }))).toBe('VALIDATION_ERROR');
    expect(run(convSnap(), convSend({ body: 'x'.repeat(2001) }))).toBe('VALIDATION_ERROR');
    expect(run(convSnap(), convSend({ messageKind: 'IMAGE' }))).toBe('VALIDATION_ERROR');
    expect(run(convSnap(), convSend({ messageKind: 'IMAGE', mediaId: '  ' }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(
      run(
        convSnap(),
        convSend({ messageKind: 'IMAGE', mediaId: 'm', body: 'y'.repeat(2001) }),
      ),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('transitionConversation read/archive/mute', () => {
  it('MARK_READ for buyer and seller', () => {
    const base = convSnap({ buyerUnreadCount: 2, sellerUnreadCount: 3 });
    const b = transitionConversation(base, { type: 'MARK_READ' }, convUserCtx('buyer'));
    expect(b.state.buyerUnreadCount).toBe(0);
    expect(b.state.sellerUnreadCount).toBe(3);
    expect(b.state.buyerLastReadAt).toEqual(convNow);
    expect(b.state.sellerLastReadAt).toBeNull();
    const s = transitionConversation(base, { type: 'MARK_READ' }, convUserCtx('seller'));
    expect(s.state.sellerUnreadCount).toBe(0);
    expect(s.state.buyerUnreadCount).toBe(2);
    expect(s.state.sellerLastReadAt).toEqual(convNow);
    expect(s.state.buyerLastReadAt).toBeNull();
    expect(
      convCode(() => transitionConversation(base, { type: 'MARK_READ' }, convUserCtx('x'))),
    ).toBe('FORBIDDEN');
  });

  it('SET_ARCHIVE becomes ARCHIVED only when both archived', () => {
    const b = transitionConversation(
      convSnap(),
      { type: 'SET_ARCHIVE', archived: true },
      convUserCtx('buyer'),
    );
    expect(b.state.status).toBe('OPEN');
    expect(b.state.buyerArchived).toBe(true);
    const s = transitionConversation(
      b.state,
      { type: 'SET_ARCHIVE', archived: true },
      convUserCtx('seller'),
    );
    expect(s.state.status).toBe('ARCHIVED');
    const un = transitionConversation(
      s.state,
      { type: 'SET_ARCHIVE', archived: false },
      convUserCtx('buyer'),
    );
    expect(un.state.status).toBe('OPEN');
    expect(
      convCode(() =>
        transitionConversation(
          convSnap({ status: 'BLOCKED' }),
          { type: 'SET_ARCHIVE', archived: true },
          convUserCtx('buyer'),
        ),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
  });

  it('SET_MUTE toggles per side', () => {
    const b = transitionConversation(
      convSnap(),
      { type: 'SET_MUTE', muted: true },
      convUserCtx('buyer'),
    );
    expect(b.state.buyerMuted).toBe(true);
    expect(b.state.sellerMuted).toBe(false);
    const s = transitionConversation(
      convSnap(),
      { type: 'SET_MUTE', muted: true },
      convUserCtx('seller'),
    );
    expect(s.state.sellerMuted).toBe(true);
    expect(s.state.buyerMuted).toBe(false);
  });
});

describe('transitionConversation BLOCK/UNBLOCK', () => {
  it('participant BLOCK cancels deal and scrubs reveals', () => {
    const r = transitionConversation(
      convSnap({ dealStage: 'NEGOTIATING' }),
      { type: 'BLOCK' },
      convUserCtx('buyer', {}, 'rq'),
    );
    expect(r.state.status).toBe('BLOCKED');
    expect(r.state.dealStage).toBe('CANCELLED');
    expect(r.state.phoneRevealedToBuyer).toBe(false);
    expect(r.state.exactLocationRevealedToBuyer).toBe(false);
    expect(r.state.blockedByUserIds).toEqual(['buyer']);
    expect(r.events[0]?.type).toBe('ConversationBlocked');
    expect(r.events[0]?.requestId).toBe('rq');
    expect(r.effects.map((e) => e.kind)).toContain('FORCE_LEAVE_SOCKET_ROOM');
  });

  it('BLOCK keeps COMPLETED and is idempotent for blocker list', () => {
    const r = transitionConversation(
      convSnap({ dealStage: 'COMPLETED', blockedByUserIds: ['buyer'] }),
      { type: 'BLOCK' },
      convUserCtx('buyer'),
    );
    expect(r.state.dealStage).toBe('COMPLETED');
    expect(r.state.blockedByUserIds).toEqual(['buyer']);
  });

  it('system worker BLOCK uses blockerId or seller default', () => {
    const a = transitionConversation(convSnap(), { type: 'BLOCK', blockerId: 'buyer' }, convSystemCtx);
    expect(a.state.blockedByUserIds).toEqual(['buyer']);
    expect(a.events[0]?.actorId).toBeUndefined();
    const b = transitionConversation(convSnap(), { type: 'BLOCK' }, convSystemCtx);
    expect(b.state.blockedByUserIds).toEqual(['seller']);
    expect(
      convCode(() => transitionConversation(convSnap(), { type: 'BLOCK' }, convUserCtx('zzz'))),
    ).toBe('FORBIDDEN');
  });

  it('UNBLOCK restores status depending on listing, other blockers', () => {
    const blocked = convSnap({ status: 'BLOCKED', blockedByUserIds: ['buyer'] });
    const unb = (over: Partial<Extract<ConversationCommand, { type: 'UNBLOCK' }>>, c = blocked) =>
      transitionConversation(
        c,
        { type: 'UNBLOCK', listingStatus: 'ACTIVE', ...over },
        convUserCtx('buyer'),
      );
    expect(unb({}).state.status).toBe('OPEN');
    expect(unb({ listingStatus: 'RESERVED', unblockerId: 'buyer', counterpartyStatus: 'ACTIVE' }).state.status).toBe('OPEN');
    expect(unb({ listingStatus: 'SOLD' }).state.status).toBe('ARCHIVED');
    expect(unb({ reverseBlockActive: true }).state.status).toBe('BLOCKED');
    const both = unb({}, convSnap({ status: 'BLOCKED', blockedByUserIds: ['buyer', 'seller'] }));
    expect(both.state.status).toBe('BLOCKED');
    expect(both.state.blockedByUserIds).toEqual(['seller']);
  });

  it('UNBLOCK rejections', () => {
    const blocked = convSnap({ status: 'BLOCKED', blockedByUserIds: ['buyer'] });
    const run = (c: ConversationSnapshot, cmd: Partial<Extract<ConversationCommand, { type: 'UNBLOCK' }>>, who = 'buyer') =>
      convCode(() =>
        transitionConversation(
          c,
          { type: 'UNBLOCK', listingStatus: 'ACTIVE', ...cmd },
          convUserCtx(who),
        ),
      );
    expect(run(blocked, { unblockerId: 'seller' })).toBe('FORBIDDEN');
    expect(run(convSnap(), {})).toBe('INVALID_STATE_TRANSITION');
    expect(run(blocked, {}, 'seller')).toBe('FORBIDDEN');
    expect(run(blocked, { counterpartyStatus: 'SUSPENDED' })).toBe('INVALID_STATE_TRANSITION');
  });
});

describe('transitionConversation deal stage & location', () => {
  it('ADVANCE_DEAL_STAGE valid, cancel clears location', () => {
    const r = transitionConversation(
      convSnap(),
      { type: 'ADVANCE_DEAL_STAGE', targetStage: 'NEGOTIATING' },
      convUserCtx('buyer'),
    );
    expect(r.state.dealStage).toBe('NEGOTIATING');
    expect(r.state.exactLocationRevealedToBuyer).toBe(true);
    const c = transitionConversation(
      convSnap(),
      { type: 'ADVANCE_DEAL_STAGE', targetStage: 'CANCELLED' },
      convSystemCtx,
    );
    expect(c.state.exactLocationRevealedToBuyer).toBe(false);
    const blockedCancel = transitionConversation(
      convSnap({ status: 'BLOCKED' }),
      { type: 'ADVANCE_DEAL_STAGE', targetStage: 'CANCELLED' },
      convUserCtx('seller'),
    );
    expect(blockedCancel.state.dealStage).toBe('CANCELLED');
  });

  it('ADVANCE_DEAL_STAGE rejections', () => {
    const run = (c: ConversationSnapshot, t: 'AGREED' | 'NEGOTIATING', who = 'buyer') =>
      convCode(() =>
        transitionConversation(c, { type: 'ADVANCE_DEAL_STAGE', targetStage: t }, convUserCtx(who)),
      );
    expect(run(convSnap({ status: 'BLOCKED' }), 'NEGOTIATING')).toBe('INVALID_STATE_TRANSITION');
    expect(run(convSnap(), 'AGREED')).toBe('INVALID_STATE_TRANSITION');
    expect(run(convSnap(), 'NEGOTIATING', 'nobody')).toBe('FORBIDDEN');
  });

  it('SET_EXACT_LOCATION_REVEAL', () => {
    const base = convSnap({ exactLocationRevealedToBuyer: false });
    const rev = transitionConversation(
      base,
      { type: 'SET_EXACT_LOCATION_REVEAL', revealed: true },
      convUserCtx('seller', {}, 'rq'),
    );
    expect(rev.state.exactLocationRevealedToBuyer).toBe(true);
    expect(rev.events[0]?.type).toBe('DealLocationRevealed');
    expect(rev.events[0]?.requestId).toBe('rq');
    const sys = transitionConversation(
      base,
      { type: 'SET_EXACT_LOCATION_REVEAL', revealed: true },
      convSystemCtx,
    );
    expect(sys.events[0]?.actorId).toBeUndefined();
    const hide = transitionConversation(
      convSnap(),
      { type: 'SET_EXACT_LOCATION_REVEAL', revealed: false },
      convUserCtx('buyer'),
    );
    expect(hide.state.exactLocationRevealedToBuyer).toBe(false);
    expect(hide.events).toHaveLength(0);
    expect(
      convCode(() =>
        transitionConversation(
          base,
          { type: 'SET_EXACT_LOCATION_REVEAL', revealed: true },
          convUserCtx('buyer'),
        ),
      ),
    ).toBe('FORBIDDEN');
    expect(
      convCode(() =>
        transitionConversation(
          convSnap({ status: 'BLOCKED' }),
          { type: 'SET_EXACT_LOCATION_REVEAL', revealed: true },
          convUserCtx('seller'),
        ),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
  });
});

describe('cascadeBlockAcrossConversations', () => {
  it('blocks matching pairs in either direction only', () => {
    const convs = [
      convSnap({ id: 'a' }),
      convSnap({ id: 'b', buyerId: 'seller', sellerId: 'buyer' }),
      convSnap({ id: 'c', buyerId: 'other' }),
    ];
    const res = cascadeBlockAcrossConversations(convs, 'buyer', 'seller', convSystemCtx);
    expect(res).toHaveLength(2);
    expect(res.every((r) => r.state.status === 'BLOCKED')).toBe(true);
    expect(res[0]?.state.blockedByUserIds).toEqual(['buyer']);
    expect(Object.isFrozen(res)).toBe(true);
  });

  it('rejects self-block and invalid clock', () => {
    expect(convCode(() => cascadeBlockAcrossConversations([], 'a', 'a', convSystemCtx))).toBe(
      'VALIDATION_ERROR',
    );
    expect(
      convCode(() => cascadeBlockAcrossConversations([], 'a', 'b', { now: new Date('x') })),
    ).toBe('VALIDATION_ERROR');
  });
});

const alerNow = new Date('2026-01-15T10:00:00.000Z'); // 15:30 IST Thursday
const alerUserCtx: MachineContext = { now: alerNow, actorId: 'u1', requestId: 'req-1' };
const alerWorkerCtx: MachineContext = { now: alerNow };

const alerPolygon: GeoJsonPolygonArea = {
  type: 'Polygon',
  coordinates: [
    [
      [77.0, 12.0],
      [77.1, 12.0],
      [77.1, 12.1],
      [77.0, 12.0],
    ],
  ],
};

function alerSearch(over: Partial<SavedSearchSnapshot> = {}): SavedSearchSnapshot {
  return {
    id: 's1',
    userId: 'u1',
    name: 'Flats',
    modeKey: 'all',
    categoryKey: null,
    filters: {},
    centerLat: 12.9,
    centerLng: 77.6,
    radiusKm: 5,
    polygon: null,
    alertFrequency: 'INSTANT',
    isPaused: false,
    lastMatchedAt: null,
    lastDigestAt: null,
    deletedAt: null,
    createdAt: alerNow,
    ...over,
  };
}

function alerWatch(over: Partial<WatchSnapshot> = {}): WatchSnapshot {
  return {
    id: 'w1',
    userId: 'u1',
    listingId: 'l1',
    priceAtWatchInr: 1000,
    alertBaselinePriceInr: 1000,
    notifyOnPriceDrop: true,
    createdAt: alerNow,
    ...over,
  };
}

function alerThrowsCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(DomainError);
    expect((e as DomainError).code).toBe(code);
    return;
  }
  throw new Error('expected throw');
}

const alerBaseCreate = {
  id: 's1',
  userId: 'u1',
  name: '  Flats  ',
  centerLat: 12.9,
  centerLng: 77.6,
  radiusKm: 5,
  activeSavedSearchCount: 0,
} as const;

describe('alertMachine quota & area guards', () => {
  it('resolves limits by tier', () => {
    expect(resolveSavedSearchLimit({})).toBe(25);
    expect(resolveSavedSearchLimit({ quotaTier: 'PRO' })).toBe(100);
    expect(resolveSavedSearchLimit({ isPro: true })).toBe(100);
    expect(resolveSavedSearchLimit({ isPro: false, quotaTier: 'FREE' })).toBe(25);
  });

  it('asserts quota', () => {
    expect(assertSavedSearchQuotaAvailable({ activeSavedSearchCount: 24 })).toBe(25);
    alerThrowsCode(() => assertSavedSearchQuotaAvailable({ activeSavedSearchCount: 25 }), 'QUOTA_EXCEEDED');
    expect(assertSavedSearchQuotaAvailable({ activeSavedSearchCount: 25, isPro: true })).toBe(100);
  });

  it('validates polygons', () => {
    expect(() => assertValidSavedSearchPolygon(alerPolygon)).not.toThrow();
    const bad = (p: unknown) => () => assertValidSavedSearchPolygon(p as GeoJsonPolygonArea);
    expect(bad({ type: 'Point', coordinates: [[[0, 0]]] })).toThrow(DomainError);
    expect(bad({ type: 'Polygon', coordinates: 'x' })).toThrow(DomainError);
    expect(bad({ type: 'Polygon', coordinates: [] })).toThrow(DomainError);
    expect(bad({ type: 'Polygon', coordinates: [[[0, 0], [1, 1], [0, 0]]] })).toThrow(/at least 4/);
    expect(bad({ type: 'Polygon', coordinates: [[[0, 0], [1], [2, 2], [0, 0]]] })).toThrow(/Invalid coordinate/);
    expect(bad({ type: 'Polygon', coordinates: [[[77, 12], [77.1, 12], [77.1, 12.1], [77, 12.5]]] })).toThrow(/closed/);
    expect(bad({ type: 'Polygon', coordinates: [[[77, 12], [77.1, 12], [77.1, 12], [77, 12]]] })).toThrow(/distinct/);
    expect(bad({ type: 'Polygon', coordinates: [[[77, 12], [77.1, 12], [77.1, 12.1], [77, 12.0000001]]] })).toThrow();
    expect(bad({ type: 'Polygon', coordinates: [[[500, 12], [77.1, 12], [77.1, 12.1], [500, 12]]] })).toThrow(DomainError);
  });

  it('validates area', () => {
    expect(() => assertValidSavedSearchArea({})).toThrow(/requires either/);
    expect(() => assertValidSavedSearchArea({ centerLat: 1, centerLng: null, radiusKm: 2 })).toThrow(DomainError);
    expect(() => assertValidSavedSearchArea({ centerLat: 1, centerLng: 1 })).toThrow(DomainError);
    expect(() => assertValidSavedSearchArea({ polygon: alerPolygon })).not.toThrow();
    expect(() => assertValidSavedSearchArea({ polygon: alerPolygon, centerLat: 12, centerLng: 77, radiusKm: 50 })).not.toThrow();
    expect(() => assertValidSavedSearchArea({ centerLat: 12, centerLng: 77, radiusKm: 1 })).not.toThrow();
    expect(() => assertValidSavedSearchArea({ centerLat: 12, centerLng: 77, radiusKm: 0.5 })).toThrow(/between/);
    expect(() => assertValidSavedSearchArea({ centerLat: 12, centerLng: 77, radiusKm: 51 })).toThrow(/between/);
    expect(() => assertValidSavedSearchArea({ centerLat: 12, centerLng: 77, radiusKm: NaN })).toThrow(/between/);
    expect(() => assertValidSavedSearchArea({ centerLat: 120, centerLng: 77, radiusKm: 5 })).toThrow(DomainError);
    expect(() => assertValidSavedSearchArea({ polygon: { type: 'Polygon', coordinates: [] } })).toThrow(DomainError);
  });
});

describe('alertMachine derive & quiet hours', () => {
  it('derives states', () => {
    expect(deriveSavedSearchState(alerSearch({ deletedAt: alerNow }))).toBe('DELETED');
    expect(deriveSavedSearchState(alerSearch({ isPaused: true }))).toBe('PAUSED');
    expect(deriveSavedSearchState(alerSearch({ alertFrequency: 'OFF' }))).toBe('MUTED_OFF');
    expect(deriveSavedSearchState(alerSearch())).toBe('ACTIVE_INSTANT');
    expect(deriveSavedSearchState(alerSearch({ alertFrequency: 'DAILY' }))).toBe('ACTIVE_DIGEST');
  });

  it('bypass types', () => {
    expect(doesNotificationBypassQuietHours('NEW_MESSAGE')).toBe(true);
    expect(doesNotificationBypassQuietHours('NEW_MATCH')).toBe(false);
  });

  it('evaluates quiet hours', () => {
    const day = evaluateQuietHoursPushSchedule({ now: alerNow, notificationType: 'NEW_MATCH' });
    expect(day).toMatchObject({ deferPush: false, delayMs: 0, istHour: 15, bypassQuietHours: false });

    const evening = evaluateQuietHoursPushSchedule({
      now: new Date('2026-01-15T17:00:00.000Z'),
      notificationType: 'NEW_MATCH',
    });
    expect(evening.deferPush).toBe(true);
    expect(evening.delayMs).toBe(8.5 * 3_600_000);
    expect(evening.scheduledSendAt.toISOString()).toBe('2026-01-16T01:30:00.000Z');

    const night = evaluateQuietHoursPushSchedule({
      now: new Date('2026-01-15T20:00:00.000Z'),
      notificationType: 'PRICE_DROP',
    });
    expect(night.delayMs).toBe(5.5 * 3_600_000);

    const bypass = evaluateQuietHoursPushSchedule({
      now: new Date('2026-01-15T17:00:00.000Z'),
      notificationType: 'NEW_MESSAGE',
    });
    expect(bypass).toMatchObject({ deferPush: false, bypassQuietHours: true, delayMs: 0 });

    const disabled = evaluateQuietHoursPushSchedule({
      now: new Date('2026-01-15T17:00:00.000Z'),
      notificationType: 'NEW_MATCH',
      quietHours: { enabled: false },
    });
    expect(disabled.deferPush).toBe(false);

    const equal = evaluateQuietHoursPushSchedule({
      now: new Date('2026-01-15T17:00:00.000Z'),
      notificationType: 'NEW_MATCH',
      quietHours: { enabled: true, startHourIst: 5, endHourIst: 5 },
    });
    expect(equal.deferPush).toBe(false);

    // same-day window 13..17 IST; now 15:30 IST
    const same = evaluateQuietHoursPushSchedule({
      now: alerNow,
      notificationType: 'NEW_MATCH',
      quietHours: { enabled: true, startHourIst: 13, endHourIst: 17 },
    });
    expect(same.delayMs).toBe(90 * 60_000);
    const sameOutside = evaluateQuietHoursPushSchedule({
      now: alerNow,
      notificationType: 'NEW_MATCH',
      quietHours: { enabled: true, startHourIst: 1, endHourIst: 5 },
    });
    expect(sameOutside.deferPush).toBe(false);
  });

  it('rejects invalid hours and clock', () => {
    for (const q of [
      { enabled: true, startHourIst: -1 },
      { enabled: true, startHourIst: 24 },
      { enabled: true, startHourIst: 1.5 },
      { enabled: true, endHourIst: -1 },
      { enabled: true, endHourIst: 24 },
      { enabled: true, endHourIst: 2.5 },
    ]) {
      expect(() =>
        evaluateQuietHoursPushSchedule({ now: alerNow, notificationType: 'NEW_MATCH', quietHours: q }),
      ).toThrow(DomainError);
    }
    expect(() =>
      evaluateQuietHoursPushSchedule({ now: new Date('x'), notificationType: 'NEW_MATCH' }),
    ).toThrow(DomainError);
  });

  it('computes digest times', () => {
    expect(computeNextIstDigestAt(alerNow, 'DAILY').toISOString()).toBe('2026-01-16T02:30:00.000Z');
    expect(computeNextIstDigestAt(new Date('2026-01-15T01:00:00.000Z'), 'DAILY').toISOString()).toBe(
      '2026-01-15T02:30:00.000Z',
    );
    expect(computeNextIstDigestAt(alerNow, 'WEEKLY').toISOString()).toBe('2026-01-19T02:30:00.000Z');
    expect(computeNextIstDigestAt(new Date('2026-01-19T01:00:00.000Z'), 'WEEKLY').toISOString()).toBe(
      '2026-01-19T02:30:00.000Z',
    );
    expect(computeNextIstDigestAt(new Date('2026-01-19T10:00:00.000Z'), 'WEEKLY').toISOString()).toBe(
      '2026-01-26T02:30:00.000Z',
    );
    expect(computeNextIstDigestAt(new Date('2026-01-18T10:00:00.000Z'), 'WEEKLY', 9).toISOString()).toBe(
      '2026-01-19T03:30:00.000Z',
    );
    expect(() => computeNextIstDigestAt(new Date('x'), 'DAILY')).toThrow(DomainError);
  });
});

describe('alertMachine createSavedSearch', () => {
  it('creates with defaults', () => {
    const r = createSavedSearch(alerBaseCreate, alerUserCtx);
    expect(r.state).toMatchObject({
      name: 'Flats',
      modeKey: 'all',
      categoryKey: null,
      alertFrequency: 'INSTANT',
      isPaused: false,
      polygon: null,
      createdAt: alerNow,
    });
    expect(r.events).toHaveLength(0);
  });

  it('creates with explicit options and polygon', () => {
    const r = createSavedSearch(
      {
        id: 's2',
        userId: 'u1',
        name: 'P',
        modeKey: 'rent',
        categoryKey: 'cars',
        filters: { a: 1 },
        polygon: alerPolygon,
        alertFrequency: 'DAILY',
        activeSavedSearchCount: 30,
        quotaTier: 'PRO',
      },
      alerUserCtx,
    );
    expect(r.state).toMatchObject({ modeKey: 'rent', categoryKey: 'cars', alertFrequency: 'DAILY', centerLat: null });
    expect(r.state.filters).toEqual({ a: 1 });
    expect(Object.isFrozen(r.state.filters)).toBe(true);
  });

  it('uses actor isPro', () => {
    const r = createSavedSearch(
      { ...alerBaseCreate, activeSavedSearchCount: 50 },
      { now: alerNow, actor: { kind: 'USER', userId: 'u1', isPro: true } },
    );
    expect(r.state.id).toBe('s1');
  });

  it('rejects invalid input', () => {
    alerThrowsCode(() => createSavedSearch(alerBaseCreate, { now: alerNow, actorId: 'other' }), 'FORBIDDEN');
    alerThrowsCode(() => createSavedSearch(alerBaseCreate, alerWorkerCtx), 'FORBIDDEN');
    alerThrowsCode(() => createSavedSearch({ ...alerBaseCreate, name: '   ' }, alerUserCtx), 'VALIDATION_ERROR');
    alerThrowsCode(
      () => createSavedSearch({ ...alerBaseCreate, activeSavedSearchCount: 25 }, alerUserCtx),
      'QUOTA_EXCEEDED',
    );
    expect(() =>
      createSavedSearch(
        { id: 's', userId: 'u1', name: 'n', activeSavedSearchCount: 0 },
        alerUserCtx,
      ),
    ).toThrow(DomainError);
    expect(() => createSavedSearch(alerBaseCreate, { now: new Date('x'), actorId: 'u1' })).toThrow(DomainError);
  });
});

describe('alertMachine transitionSavedSearch', () => {
  const alerRun = (s: SavedSearchSnapshot, c: SavedSearchCommand, ctx: MachineContext) =>
    transitionSavedSearch(s, c, ctx);

  it('rejects deleted and bad clock', () => {
    alerThrowsCode(
      () => alerRun(alerSearch({ deletedAt: alerNow }), { type: 'PAUSE' }, alerUserCtx),
      'INVALID_STATE_TRANSITION',
    );
    expect(() => alerRun(alerSearch(), { type: 'PAUSE' }, { now: new Date('x'), actorId: 'u1' })).toThrow(DomainError);
  });

  it('UPDATE happy path & fallbacks', () => {
    const noop = alerRun(alerSearch(), { type: 'UPDATE' }, alerUserCtx);
    expect(noop.state).toMatchObject({ name: 'Flats', alertFrequency: 'INSTANT', radiusKm: 5 });

    const full = alerRun(
      alerSearch(),
      {
        type: 'UPDATE',
        name: '  New ',
        alertFrequency: 'WEEKLY',
        filters: { x: 1 },
        centerLat: 13,
        centerLng: 78,
        radiusKm: 10,
        polygon: null,
      },
      alerUserCtx,
    );
    expect(full.state).toMatchObject({ name: 'New', alertFrequency: 'WEEKLY', centerLat: 13, centerLng: 78, radiusKm: 10 });
    expect(full.state.filters).toEqual({ x: 1 });
    expect(Object.isFrozen(full.state.filters)).toBe(true);

    const poly = alerRun(
      alerSearch({ centerLat: null, centerLng: null, radiusKm: null }),
      { type: 'UPDATE', polygon: alerPolygon },
      alerUserCtx,
    );
    expect(poly.state.polygon).toBe(alerPolygon);
  });

  it('UPDATE errors', () => {
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'UPDATE' }, { now: alerNow, actorId: 'x' }), 'FORBIDDEN');
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'UPDATE', name: ' ' }, alerUserCtx), 'VALIDATION_ERROR');
    alerThrowsCode(
      () => alerRun(alerSearch(), { type: 'UPDATE', radiusKm: 99 }, alerUserCtx),
      'VALIDATION_ERROR',
    );
  });

  it('PAUSE by owner and system worker; rejects others', () => {
    expect(alerRun(alerSearch(), { type: 'PAUSE' }, alerUserCtx).state.isPaused).toBe(true);
    expect(alerRun(alerSearch(), { type: 'PAUSE' }, alerWorkerCtx).state.isPaused).toBe(true);
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'PAUSE' }, { now: alerNow, actorId: 'x' }), 'FORBIDDEN');
    alerThrowsCode(
      () => alerRun(alerSearch(), { type: 'PAUSE' }, { now: alerNow, actorId: 'u1', actorStatus: 'SUSPENDED' }),
      'FORBIDDEN',
    );
  });

  it('RESUME', () => {
    const paused = alerSearch({ isPaused: true });
    expect(alerRun(paused, { type: 'RESUME' }, alerUserCtx).state.isPaused).toBe(false);
    expect(alerRun(paused, { type: 'RESUME', activeSavedSearchCount: 3 }, alerUserCtx).state.isPaused).toBe(false);
    expect(
      alerRun(
        paused,
        { type: 'RESUME', activeSavedSearchCount: 30, quotaTier: 'PRO' },
        { now: alerNow, actor: { kind: 'USER', userId: 'u1', isPro: false } },
      ).state.isPaused,
    ).toBe(false);
    alerThrowsCode(() => alerRun(paused, { type: 'RESUME', activeSavedSearchCount: 25 }, alerUserCtx), 'QUOTA_EXCEEDED');
    alerThrowsCode(() => alerRun(paused, { type: 'RESUME' }, { now: alerNow, actorId: 'x' }), 'FORBIDDEN');
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'RESUME' }, alerUserCtx), 'INVALID_STATE_TRANSITION');
  });

  it('MATCH_LISTING INSTANT', () => {
    const r = alerRun(
      alerSearch(),
      { type: 'MATCH_LISTING', listingId: 'l9', listingSellerId: 'seller' },
      { now: alerNow, requestId: 'r' },
    );
    expect(r.state.lastMatchedAt).toBe(alerNow);
    expect(r.events).toHaveLength(1);
    expect(r.effects).toEqual([
      { kind: 'RECORD_SAVED_SEARCH_MATCH', savedSearchId: 's1', listingId: 'l9' },
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: 'u1',
        notificationType: 'NEW_MATCH',
        dedupKey: 'match:s1:l9',
        collapseKey: 'match_s1',
        delayMs: 0,
      },
    ]);
  });

  it('MATCH_LISTING INSTANT in quiet hours without requestId', () => {
    const r = alerRun(
      alerSearch(),
      {
        type: 'MATCH_LISTING',
        listingId: 'l9',
        listingSellerId: 'seller',
        quietHours: { enabled: true },
      },
      { now: new Date('2026-01-15T17:00:00.000Z') },
    );
    expect(r.effects[1]).toMatchObject({ delayMs: 8.5 * 3_600_000 });
  });

  it('MATCH_LISTING digest', () => {
    const d = alerRun(
      alerSearch({ alertFrequency: 'DAILY' }),
      { type: 'MATCH_LISTING', listingId: 'l9', listingSellerId: 'seller' },
      alerWorkerCtx,
    );
    expect(d.effects[1]).toEqual({
      kind: 'QUEUE_FOR_DIGEST',
      savedSearchId: 's1',
      listingId: 'l9',
      frequency: 'DAILY',
      nextDigestAt: '2026-01-16T02:30:00.000Z',
    });
    const w = alerRun(
      alerSearch({ alertFrequency: 'WEEKLY' }),
      { type: 'MATCH_LISTING', listingId: 'l9', listingSellerId: 'seller' },
      alerWorkerCtx,
    );
    expect(w.effects[1]).toMatchObject({ frequency: 'WEEKLY', nextDigestAt: '2026-01-19T02:30:00.000Z' });
  });

  it('MATCH_LISTING skip conditions', () => {
    const base = { type: 'MATCH_LISTING', listingId: 'l9', listingSellerId: 'seller' } as const;
    const cases: [SavedSearchSnapshot, SavedSearchCommand][] = [
      [alerSearch({ isPaused: true }), base],
      [alerSearch({ alertFrequency: 'OFF' }), base],
      [alerSearch(), { ...base, ownerStatus: 'SUSPENDED' }],
      [alerSearch(), { ...base, listingSellerId: 'u1' }],
      [alerSearch(), { ...base, isBlocked: true }],
      [alerSearch(), { ...base, alreadyMatched: true }],
    ];
    for (const [s, c] of cases) {
      const r = alerRun(s, c, alerWorkerCtx);
      expect(r.state).toEqual(s);
      expect(r.events).toHaveLength(0);
      expect(r.effects).toHaveLength(0);
    }
  });

  it('MATCH_LISTING and MARK_DIGEST_SENT require worker', () => {
    alerThrowsCode(
      () => alerRun(alerSearch(), { type: 'MATCH_LISTING', listingId: 'l', listingSellerId: 's' }, alerUserCtx),
      'FORBIDDEN',
    );
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'MARK_DIGEST_SENT' }, alerUserCtx), 'FORBIDDEN');
    expect(alerRun(alerSearch(), { type: 'MARK_DIGEST_SENT' }, alerWorkerCtx).state.lastDigestAt).toBe(alerNow);
  });

  it('DELETE', () => {
    const r = alerRun(alerSearch(), { type: 'DELETE' }, alerUserCtx);
    expect(r.state).toMatchObject({ isPaused: true, deletedAt: alerNow });
    alerThrowsCode(() => alerRun(alerSearch(), { type: 'DELETE' }, { now: alerNow, actorId: 'x' }), 'FORBIDDEN');
  });
});

describe('alertMachine watches', () => {
  const alerWatchInput = {
    id: 'w1',
    userId: 'u1',
    listingId: 'l1',
    listingSellerId: 'seller',
    listingStatus: 'ACTIVE',
    listingPriceInr: 1000,
  } as const;

  it('creates a watch', () => {
    const r = createWatch(alerWatchInput, alerUserCtx);
    expect(r.state).toMatchObject({
      priceAtWatchInr: 1000,
      alertBaselinePriceInr: 1000,
      notifyOnPriceDrop: true,
      createdAt: alerNow,
    });
    expect(r.events).toHaveLength(1);
    const r2 = createWatch(
      { ...alerWatchInput, listingStatus: 'RESERVED', notifyOnPriceDrop: false },
      { now: alerNow, actorId: 'u1' },
    );
    expect(r2.state.notifyOnPriceDrop).toBe(false);
  });

  it('rejects invalid watches', () => {
    alerThrowsCode(() => createWatch(alerWatchInput, { now: alerNow, actorId: 'x' }), 'FORBIDDEN');
    alerThrowsCode(() => createWatch({ ...alerWatchInput, listingSellerId: 'u1' }, alerUserCtx), 'FORBIDDEN');
    alerThrowsCode(() => createWatch({ ...alerWatchInput, isBlocked: true }, alerUserCtx), 'FORBIDDEN');
    alerThrowsCode(
      () => createWatch({ ...alerWatchInput, listingStatus: 'SOLD' }, alerUserCtx),
      'INVALID_STATE_TRANSITION',
    );
    expect(() => createWatch(alerWatchInput, { now: new Date('x'), actorId: 'u1' })).toThrow(DomainError);
  });

  it('evaluates price drop trigger and resets baseline', () => {
    const r = evaluateWatchPriceDrop(
      alerWatch(),
      { oldPriceInr: 1000, newPriceInr: 900, listingStatus: 'ACTIVE' },
      alerUserCtx,
    );
    expect(r.triggered).toBe(true);
    expect(r.state.alertBaselinePriceInr).toBe(900);
    expect(r.events).toHaveLength(1);
    expect(r.effects).toEqual([
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: 'u1',
        notificationType: 'PRICE_DROP',
        dedupKey: 'price_drop:l1:900',
        collapseKey: 'price_l1',
        delayMs: 0,
      },
    ]);
  });

  it('defers during quiet hours, no requestId', () => {
    const r = evaluateWatchPriceDrop(
      alerWatch(),
      {
        oldPriceInr: 1000,
        newPriceInr: 900,
        listingStatus: 'ACTIVE',
        ownerStatus: 'ACTIVE',
        quietHours: { enabled: true },
      },
      { now: new Date('2026-01-15T17:00:00.000Z') },
    );
    expect(r.effects[0]).toMatchObject({ delayMs: 8.5 * 3_600_000 });
  });

  it('does not trigger when conditions fail', () => {
    const base = { oldPriceInr: 1000, newPriceInr: 900, listingStatus: 'ACTIVE' } as const;
    const w = alerWatch();
    const cases: [WatchSnapshot, Parameters<typeof evaluateWatchPriceDrop>[1]][] = [
      [alerWatch({ notifyOnPriceDrop: false }), base],
      [w, { ...base, listingStatus: 'SOLD' }],
      [w, { ...base, ownerStatus: 'SUSPENDED' }],
      [w, { ...base, isBlocked: true }],
      [w, { ...base, newPriceInr: 980 }],
      [alerWatch({ alertBaselinePriceInr: 500 }), { ...base, oldPriceInr: 1000, newPriceInr: 600 }],
    ];
    for (const [watch, input] of cases) {
      const r = evaluateWatchPriceDrop(watch, input, alerUserCtx);
      expect(r.triggered).toBe(false);
      expect(r.state).toEqual(watch);
      expect(r.effects).toHaveLength(0);
    }
    expect(() => evaluateWatchPriceDrop(w, base, { now: new Date('x') })).toThrow(DomainError);
  });
});

const veriNow = new Date('2026-01-10T00:00:00.000Z');
const veriPast = new Date('2026-01-01T00:00:00.000Z');
const veriFuture = new Date('2027-01-01T00:00:00.000Z');

const veriUserCtx: MachineContext = { now: veriNow, actorId: 'u1', requestId: 'req-1' };
const veriSysCtx: MachineContext = { now: veriNow };
const veriModCtx: MachineContext = { now: veriNow, actorId: 'm1', actorRole: 'MODERATOR' };
const veriAdminCtx: MachineContext = { now: veriNow, actorId: 'a1', actorRole: 'ADMIN' };

function veriSnap(over: Partial<VerificationSnapshot> = {}): VerificationSnapshot {
  return {
    id: 'v1',
    userId: 'u1',
    type: 'EMAIL',
    status: 'PENDING',
    maskedTarget: 'a***@x.com',
    providerRef: null,
    verifiedAt: null,
    expiresAt: null,
    rejectedReason: null,
    createdAt: veriPast,
    updatedAt: veriPast,
    ...over,
  };
}

function veriInput(over: Partial<InitiateVerificationInput> = {}): InitiateVerificationInput {
  return { id: 'v1', userId: 'u1', type: 'EMAIL', maskedTarget: '  a***@x.com ', ...over };
}

function veriCode(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    if (isDomainError(e)) return e.code;
    throw e;
  }
  throw new Error('expected throw');
}

describe('isVerificationExpired', () => {
  it('detects expiry only for VERIFIED with past/equal expiresAt', () => {
    expect(isVerificationExpired({ status: 'VERIFIED', expiresAt: veriPast }, veriNow)).toBe(true);
    expect(isVerificationExpired({ status: 'VERIFIED', expiresAt: veriNow }, veriNow)).toBe(true);
    expect(isVerificationExpired({ status: 'VERIFIED', expiresAt: veriFuture }, veriNow)).toBe(false);
    expect(isVerificationExpired({ status: 'VERIFIED', expiresAt: null }, veriNow)).toBe(false);
    expect(isVerificationExpired({ status: 'PENDING', expiresAt: veriPast }, veriNow)).toBe(false);
  });

  it('rejects invalid clock', () => {
    expect(veriCode(() => isVerificationExpired({ status: 'VERIFIED', expiresAt: null }, new Date('x')))).toBe(
      'VALIDATION_ERROR',
    );
  });
});

describe('initiateVerification', () => {
  it('creates a trimmed PENDING snapshot', () => {
    const r = initiateVerification(veriInput({ providerRef: 'p1' }), veriUserCtx);
    expect(r.state).toMatchObject({
      status: 'PENDING',
      maskedTarget: 'a***@x.com',
      providerRef: 'p1',
      createdAt: veriNow,
    });
    expect(r.events).toHaveLength(0);
    expect(r.effects).toHaveLength(0);
  });

  it('defaults providerRef to null', () => {
    expect(initiateVerification(veriInput(), veriUserCtx).state.providerRef).toBeNull();
  });

  it('rejects bad clock, inactive/other user', () => {
    expect(veriCode(() => initiateVerification(veriInput(), { now: new Date('x') }))).toBe('VALIDATION_ERROR');
    expect(veriCode(() => initiateVerification(veriInput(), veriSysCtx))).toBe('FORBIDDEN');
    expect(veriCode(() => initiateVerification(veriInput({ userId: 'u2' }), veriUserCtx))).toBe('FORBIDDEN');
  });

  it('enforces rate limit, conflicts and empty target', () => {
    expect(veriCode(() => initiateVerification(veriInput({ requestsInLast15m: 3 }), veriUserCtx))).toBe(
      'RATE_LIMITED',
    );
    expect(initiateVerification(veriInput({ requestsInLast15m: 2 }), veriUserCtx).state.status).toBe('PENDING');
    expect(
      veriCode(() => initiateVerification(veriInput({ targetAlreadyClaimedByAnotherAccount: true }), veriUserCtx)),
    ).toBe('CONFLICT');
    expect(
      veriCode(() => initiateVerification(veriInput({ alreadyVerifiedOnSameTarget: true }), veriUserCtx)),
    ).toBe('CONFLICT');
    expect(veriCode(() => initiateVerification(veriInput({ maskedTarget: '   ' }), veriUserCtx))).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('enforces prerequisites for GOVT_ID and DEALER_GST', () => {
    const govt = veriInput({ type: 'GOVT_ID' });
    expect(veriCode(() => initiateVerification({ ...govt, userPhoneVerified: false }, veriUserCtx))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(
      veriCode(() =>
        initiateVerification(govt, { ...veriUserCtx, actor: { kind: 'USER', userId: 'u1', phoneVerified: false } }),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
    expect(
      initiateVerification(govt, { ...veriUserCtx, actor: { kind: 'USER', userId: 'u1', phoneVerified: true } }).state
        .type,
    ).toBe('GOVT_ID');
    expect(initiateVerification(govt, veriUserCtx).state.type).toBe('GOVT_ID');

    const gst = veriInput({ type: 'DEALER_GST' });
    expect(veriCode(() => initiateVerification({ ...gst, userGovtIdVerified: false }, veriUserCtx))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(initiateVerification({ ...gst, userGovtIdVerified: true }, veriUserCtx).state.type).toBe('DEALER_GST');
  });
});

describe('transitionVerification VERIFY_SUCCESS', () => {
  it('system worker verifies with trust bonus capped at 100', () => {
    const r = transitionVerification(
      veriSnap({ type: 'GOVT_ID', providerRef: 'old' }),
      { type: 'VERIFY_SUCCESS', currentTrustScore: 90, expiresAt: veriFuture, providerRef: 'new' },
      veriSysCtx,
    );
    expect(r.state).toMatchObject({ status: 'VERIFIED', providerRef: 'new', expiresAt: veriFuture, verifiedAt: veriNow });
    expect(r.effects[0]).toMatchObject({ verified: true, trustScore: 100 });
    expect(r.effects[1]).toMatchObject({ kind: 'ENQUEUE_NOTIFICATION' });
    expect(r.events).toHaveLength(1);
  });

  it('keeps providerRef when undefined, no bonus if previously verified, clamps negative', () => {
    const r = transitionVerification(
      veriSnap({ providerRef: 'keep' }),
      { type: 'VERIFY_SUCCESS', currentTrustScore: -10, wasPreviouslyVerified: true },
      veriUserCtx,
    );
    expect(r.state.providerRef).toBe('keep');
    expect(r.state.expiresAt).toBeNull();
    expect(r.effects[0]).toMatchObject({ trustScore: 0 });
  });

  it('owner, moderator and admin may confirm; other users may not', () => {
    const cmd = { type: 'VERIFY_SUCCESS', currentTrustScore: 10 } as const;
    expect(transitionVerification(veriSnap(), cmd, veriUserCtx).state.status).toBe('VERIFIED');
    expect(transitionVerification(veriSnap(), cmd, veriModCtx).state.status).toBe('VERIFIED');
    expect(transitionVerification(veriSnap(), cmd, veriAdminCtx).state.status).toBe('VERIFIED');
    expect(veriCode(() => transitionVerification(veriSnap(), cmd, { now: veriNow, actorId: 'other' }))).toBe(
      'FORBIDDEN',
    );
    expect(
      veriCode(() =>
        transitionVerification(veriSnap(), cmd, { now: veriNow, actorId: 'u1', actorStatus: 'SUSPENDED' }),
      ),
    ).toBe('FORBIDDEN');
  });

  it('rejects non-PENDING and claimed-by-other', () => {
    expect(
      veriCode(() =>
        transitionVerification(veriSnap({ status: 'VERIFIED' }), { type: 'VERIFY_SUCCESS', currentTrustScore: 1 }, veriSysCtx),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
    expect(
      veriCode(() =>
        transitionVerification(
          veriSnap(),
          { type: 'VERIFY_SUCCESS', currentTrustScore: 1, providerSubjectClaimedByAnotherAccount: true },
          veriSysCtx,
        ),
      ),
    ).toBe('CONFLICT');
  });

  it('rejects invalid clock', () => {
    expect(
      veriCode(() =>
        transitionVerification(veriSnap(), { type: 'VERIFY_SUCCESS', currentTrustScore: 1 }, { now: new Date('x') }),
      ),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('transitionVerification VERIFY_REJECT', () => {
  it('system worker rejects PENDING without sync effect', () => {
    const r = transitionVerification(veriSnap(), { type: 'VERIFY_REJECT', reason: '  bad doc ' }, veriSysCtx);
    expect(r.state).toMatchObject({ status: 'REJECTED', rejectedReason: 'bad doc' });
    expect(r.effects).toHaveLength(1);
    expect(r.effects[0]).toMatchObject({ kind: 'ENQUEUE_NOTIFICATION' });
  });

  it('moderator rejects PENDING; plain user cannot', () => {
    const cmd = { type: 'VERIFY_REJECT', reason: 'x' } as const;
    expect(transitionVerification(veriSnap(), cmd, veriModCtx).state.status).toBe('REJECTED');
    expect(veriCode(() => transitionVerification(veriSnap(), cmd, veriUserCtx))).toBe('FORBIDDEN');
  });

  it('moderator revokes VERIFIED with trust deduction (explicit and default score)', () => {
    const verified = veriSnap({ status: 'VERIFIED', type: 'GOVT_ID', verifiedAt: veriPast });
    const a = transitionVerification(verified, { type: 'VERIFY_REJECT', reason: 'fraud', currentTrustScore: 30 }, veriModCtx);
    expect(a.state.verifiedAt).toBeNull();
    expect(a.effects[0]).toMatchObject({ kind: 'SYNC_USER_VERIFICATION_FLAG', verified: false, trustScore: 10 });
    const b = transitionVerification(verified, { type: 'VERIFY_REJECT', reason: 'fraud' }, veriAdminCtx);
    expect(b.effects[0]).toMatchObject({ trustScore: 30 });
    const c = transitionVerification(verified, { type: 'VERIFY_REJECT', reason: 'fraud', currentTrustScore: 5 }, veriModCtx);
    expect(c.effects[0]).toMatchObject({ trustScore: 0 });
    expect(
      veriCode(() => transitionVerification(verified, { type: 'VERIFY_REJECT', reason: 'f' }, veriSysCtx)),
    ).toBe('FORBIDDEN');
  });

  it('preserves verifiedAt when rejecting pending', () => {
    const r = transitionVerification(
      veriSnap({ verifiedAt: veriPast }),
      { type: 'VERIFY_REJECT', reason: 'r' },
      veriSysCtx,
    );
    expect(r.state.verifiedAt).toBe(veriPast);
  });

  it('rejects already REJECTED and empty reason', () => {
    expect(
      veriCode(() =>
        transitionVerification(veriSnap({ status: 'REJECTED' }), { type: 'VERIFY_REJECT', reason: 'x' }, veriModCtx),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
    expect(
      veriCode(() => transitionVerification(veriSnap(), { type: 'VERIFY_REJECT', reason: '  ' }, veriModCtx)),
    ).toBe('VALIDATION_ERROR');
  });

  it('includes actorId only when actor has one', () => {
    const sys = transitionVerification(veriSnap(), { type: 'VERIFY_REJECT', reason: 'x' }, veriSysCtx);
    const mod = transitionVerification(veriSnap(), { type: 'VERIFY_REJECT', reason: 'x' }, veriModCtx);
    expect(JSON.stringify(sys.events[0])).not.toContain('"actorId"');
    expect(JSON.stringify(mod.events[0])).toContain('m1');
  });
});

describe('transitionVerification RETRY', () => {
  const rejected = veriSnap({ status: 'REJECTED', rejectedReason: 'bad', providerRef: 'old', maskedTarget: 'old' });

  it('owner retries REJECTED, keeping target/ref by default', () => {
    const r = transitionVerification(rejected, { type: 'RETRY' }, veriUserCtx);
    expect(r.state).toMatchObject({
      status: 'PENDING',
      maskedTarget: 'old',
      providerRef: 'old',
      rejectedReason: null,
      verifiedAt: null,
      expiresAt: null,
    });
  });

  it('applies new target and providerRef (including null)', () => {
    const r = transitionVerification(
      rejected,
      { type: 'RETRY', maskedTarget: ' new ', providerRef: null, requestsInLast15m: 1 },
      veriUserCtx,
    );
    expect(r.state).toMatchObject({ maskedTarget: 'new', providerRef: null });
  });

  it('retries expired VERIFIED', () => {
    const r = transitionVerification(
      veriSnap({ status: 'VERIFIED', expiresAt: veriPast }),
      { type: 'RETRY' },
      veriUserCtx,
    );
    expect(r.state.status).toBe('PENDING');
  });

  it('rejects non-owner, wrong status, rate limit, empty target', () => {
    expect(veriCode(() => transitionVerification(rejected, { type: 'RETRY' }, { now: veriNow, actorId: 'z' }))).toBe(
      'FORBIDDEN',
    );
    expect(veriCode(() => transitionVerification(veriSnap(), { type: 'RETRY' }, veriUserCtx))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(
      veriCode(() => transitionVerification(rejected, { type: 'RETRY', requestsInLast15m: 3 }, veriUserCtx)),
    ).toBe('RATE_LIMITED');
    expect(
      veriCode(() => transitionVerification(rejected, { type: 'RETRY', maskedTarget: ' ' }, veriUserCtx)),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('transitionVerification EXPIRE', () => {
  const expiredSnap = veriSnap({ status: 'VERIFIED', type: 'DEALER_GST', expiresAt: veriPast, verifiedAt: veriPast });

  it('system worker expires with trust deduction and floor at zero', () => {
    const r = transitionVerification(expiredSnap, { type: 'EXPIRE', currentTrustScore: 25 }, veriUserCtxless());
    expect(r.state).toMatchObject({ status: 'REJECTED', rejectedReason: 'VERIFICATION_EXPIRED' });
    expect(r.effects[0]).toMatchObject({ verified: false, trustScore: 25 - VERIFICATION_TRUST_BONUS.DEALER_GST });
    expect(r.effects[1]).toMatchObject({ kind: 'ENQUEUE_NOTIFICATION' });
    const z = transitionVerification(expiredSnap, { type: 'EXPIRE', currentTrustScore: 2 }, veriSysCtx);
    expect(z.effects[0]).toMatchObject({ trustScore: 0 });
  });

  it('rejects non-system actor and non-expired record', () => {
    expect(veriCode(() => transitionVerification(expiredSnap, { type: 'EXPIRE', currentTrustScore: 1 }, veriModCtx))).toBe(
      'FORBIDDEN',
    );
    expect(
      veriCode(() =>
        transitionVerification(
          veriSnap({ status: 'VERIFIED', expiresAt: veriFuture }),
          { type: 'EXPIRE', currentTrustScore: 1 },
          veriSysCtx,
        ),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
  });
});

function veriUserCtxless(): MachineContext {
  return { now: veriNow, requestId: 'req-9' };
}

const modeNow = new Date('2026-06-01T12:00:00.000Z');

function modeCtx(overrides: Partial<MachineContext> = {}): MachineContext {
  return { now: modeNow, ...overrides };
}

const modeUserCtx = (id = 'u1', phoneVerified = true, extra: Partial<MachineContext> = {}) =>
  modeCtx({ actor: { kind: 'USER', userId: id, role: 'USER', userStatus: 'ACTIVE', phoneVerified }, ...extra });
const modeModCtx = (id = 'm1') => modeCtx({ actorId: id, actorRole: 'MODERATOR' });
const modeAdminCtx = (id = 'a1') => modeCtx({ actorId: id, actorRole: 'ADMIN' });

function modeReportInput(overrides: Partial<SubmitReportInput> = {}): SubmitReportInput {
  return {
    id: 'r1',
    reporterId: 'u1',
    targetType: 'LISTING',
    targetId: 'l1',
    targetOwnerId: 'owner',
    reason: 'SCAM',
    ...overrides,
  };
}

function modeReport(overrides: Partial<ReportSnapshot> = {}): ReportSnapshot {
  return {
    id: 'r1',
    reporterId: 'u1',
    targetType: 'LISTING',
    targetId: 'l1',
    targetOwnerId: 'owner',
    reason: 'SCAM',
    notes: null,
    status: 'OPEN',
    assignedToId: null,
    resolvedById: null,
    resolvedAt: null,
    createdAt: modeNow,
    ...overrides,
  };
}

function modeAppeal(overrides: Partial<ModerationAppealSnapshot> = {}): ModerationAppealSnapshot {
  return {
    id: 'ap1',
    moderationActionId: 'act1',
    appellantUserId: 'owner',
    originalModeratorId: 'm0',
    originalActionType: 'REMOVE',
    isTier4PermanentBan: false,
    status: 'SUBMITTED',
    reasonText: 'long enough reason',
    reviewerId: null,
    decisionNote: null,
    decidedAt: null,
    createdAt: modeNow,
    ...overrides,
  };
}

describe('computeAggregateRiskScore', () => {
  it('returns LOW/0 for empty or invalid scores', () => {
    expect(computeAggregateRiskScore([])).toEqual({ riskScore: 0, riskLevel: 'LOW' });
    expect(computeAggregateRiskScore([0, -5, Number.NaN])).toEqual({ riskScore: 0, riskLevel: 'LOW' });
  });

  it('combines max with 0.35 of the rest and maps levels', () => {
    expect(computeAggregateRiskScore([30])).toEqual({ riskScore: 30, riskLevel: 'LOW' });
    expect(computeAggregateRiskScore([40])).toEqual({ riskScore: 40, riskLevel: 'MEDIUM' });
    expect(computeAggregateRiskScore([50, 20, 10])).toEqual({ riskScore: 61, riskLevel: 'MEDIUM' });
    expect(computeAggregateRiskScore([80])).toEqual({ riskScore: 80, riskLevel: 'HIGH' });
    expect(computeAggregateRiskScore([90, 90, 90])).toEqual({ riskScore: 100, riskLevel: 'HIGH' });
    expect(computeAggregateRiskScore([500]).riskScore).toBe(100);
  });
});

describe('computeReporterWeight', () => {
  it('assigns 0 for unverified, 0.25 for <48h, 1.0 for standard verified, and 1.5 for govtId or trustScore >= 75', () => {
    expect(computeReporterWeight({ phoneVerified: false, accountAgeHours: 100, govtIdVerified: true })).toBe(0);
    expect(computeReporterWeight({ phoneVerified: true, accountAgeHours: 24, govtIdVerified: true })).toBe(0.25);
    expect(computeReporterWeight({ phoneVerified: true, accountAgeHours: 48, trustScore: 50 })).toBe(1.0);
    expect(computeReporterWeight({ phoneVerified: true, accountAgeHours: 48, govtIdVerified: true })).toBe(1.5);
    expect(computeReporterWeight({ phoneVerified: true, accountAgeHours: 72, trustScore: 75 })).toBe(1.5);
  });
});

describe('submitReport', () => {
  it('creates an OPEN report with trimmed notes, hideForReporter, and CREATE_RISK_SIGNAL for single severe report on established seller', () => {
    const r = submitReport(modeReportInput({ notes: '  hi  ' }), modeUserCtx('u1', true, { requestId: 'req' }));
    expect(r.state.status).toBe('OPEN');
    expect(r.state.notes).toBe('hi');
    expect(r.hideForReporter).toBe(true);
    expect(r.events).toHaveLength(1);
    expect(r.events[0]?.type).toBe('ReportSubmitted');
    expect(r.events[0]?.requestId).toBe('req');
    expect(r.effects).toEqual([
      {
        kind: 'CREATE_RISK_SIGNAL',
        targetType: 'LISTING',
        targetId: 'l1',
        signalType: 'HIGH_REPORT_VELOCITY',
        riskLevel: 'MEDIUM',
        score: 45,
        reason: 'SCAM',
      },
    ]);
  });

  it('keeps listing ACTIVE with hideForReporter=true on single standard report (Case A)', () => {
    const r = evaluateReportSubmission(
      modeReportInput({ reason: 'WRONG_CATEGORY' }),
      modeUserCtx('u1', true),
    );
    expect(r.hideForReporter).toBe(true);
    expect(r.events).toHaveLength(1);
    expect(r.effects).toHaveLength(0);
  });

  it('auto-quarantines on single severe report against brand-new unverified seller (Case B)', () => {
    const r = evaluateReportSubmission(
      modeReportInput({
        reason: 'OFFENSIVE',
        sellerAccountAgeHours: 12,
        sellerTrustScore: 40,
        sellerGovtIdVerified: false,
      }),
      modeUserCtx('u1', true),
    );
    expect(r.hideForReporter).toBe(true);
    expect(r.events.map((e) => e.type)).toEqual(['ReportSubmitted', 'RiskThresholdBreached']);
    expect(r.effects).toEqual([
      {
        kind: 'AUTO_QUARANTINE_LISTING',
        listingId: 'l1',
        aggregateRiskScore: 80,
        reason: 'SINGLE_SEVERE_REPORT_NEW_SELLER',
      },
    ]);
  });

  it('auto-quarantines on multi-reporter standard threshold >= 3 distinct & >= 3.0 weight (Case D)', () => {
    const r = evaluateReportSubmission(
      modeReportInput({
        reason: 'MISLEADING',
        priorDistinctStandardReporters72h: 2,
        priorWeightedStandardTotal72h: 2.0,
      }),
      modeUserCtx('u1', true),
    );
    expect(r.events.map((e) => e.type)).toEqual(['ReportSubmitted', 'RiskThresholdBreached']);
    expect(r.effects).toEqual([
      {
        kind: 'AUTO_QUARANTINE_LISTING',
        listingId: 'l1',
        aggregateRiskScore: 75,
        reason: 'MULTI_REPORTER_STANDARD_THRESHOLD',
      },
    ]);
  });

  it('nulls blank notes and omits requestId', () => {
    const r = submitReport(modeReportInput({ notes: '   ', reason: 'SPAM' }), modeUserCtx());
    expect(r.state.notes).toBeNull();
    expect(r.events[0]?.requestId).toBeUndefined();
    const r2 = submitReport(modeReportInput({ reason: 'SPAM' }), modeUserCtx());
    expect(r2.state.notes).toBeNull();
  });

  it('rejects invalid clock, inactive, mismatched, self-report, duplicate and rate-limited', () => {
    expect(() => submitReport(modeReportInput(), { now: new Date(Number.NaN) })).toThrow();
    expect(() => submitReport(modeReportInput(), modeCtx())).toThrow();
    expect(() => submitReport(modeReportInput(), modeUserCtx('other'))).toThrow(/match reporterId/);
    expect(() => submitReport(modeReportInput({ targetOwnerId: 'u1' }), modeUserCtx())).toThrow(/themselves/);
    expect(() => submitReport(modeReportInput({ targetId: 'u1' }), modeUserCtx())).toThrow(/themselves/);
    expect(() => submitReport(modeReportInput({ alreadyReportedWithin24h: true }), modeUserCtx())).toThrow(/already/);
    expect(() => submitReport(modeReportInput({ reportsSubmittedInLastHour: 10 }), modeUserCtx())).toThrow(/limit/);
    expect(() => submitReport(modeReportInput({ reportsSubmittedInLastHour: 9 }), modeUserCtx())).not.toThrow();
  });

  it('auto-quarantines an ACTIVE listing at weighted threshold >= 3', () => {
    const r = submitReport(modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 2 }), modeUserCtx('u1', true, { requestId: 'q' }));
    expect(r.events.map((e) => e.type)).toEqual(['ReportSubmitted', 'RiskThresholdBreached']);
    expect(r.effects).toEqual([
      { kind: 'AUTO_QUARANTINE_LISTING', listingId: 'l1', aggregateRiskScore: 85, reason: 'HIGH_VERIFIED_REPORT_VELOCITY' },
    ]);
    const explicit = submitReport(
      modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 2, currentListingStatus: 'ACTIVE' }),
      modeUserCtx(),
    );
    expect(explicit.effects).toHaveLength(1);
  });

  it('breaches without quarantine for non-listing or non-active targets', () => {
    const user = submitReport(
      modeReportInput({ targetType: 'USER', priorDistinctVerifiedHighSevReporters24h: 2, reason: 'PROHIBITED_ITEM' }),
      modeUserCtx(),
    );
    expect(user.events).toHaveLength(2);
    expect(user.effects).toHaveLength(0);
    const paused = submitReport(
      modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 2, currentListingStatus: 'PAUSED' }),
      modeUserCtx(),
    );
    expect(paused.events).toHaveLength(2);
    expect(paused.effects).toHaveLength(0);
  });

  it('weights young and unverified reporters lower', () => {
    const young = submitReport(
      modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 1, reporterAccountAgeHours: 10 }),
      modeUserCtx(),
    );
    expect(young.events).toHaveLength(1);
    expect(young.effects).toHaveLength(0);
    const unverified = submitReport(
      modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 2 }),
      modeUserCtx('u1', false),
    );
    expect(unverified.events).toHaveLength(1);
    expect(unverified.effects).toHaveLength(0);
    const lowSev = submitReport(
      modeReportInput({ priorDistinctVerifiedHighSevReporters24h: 5, reason: 'SPAM' }),
      modeUserCtx(),
    );
    expect(lowSev.events).toHaveLength(1);
    expect(lowSev.effects).toHaveLength(0);
  });
});

describe('transitionReport', () => {
  it('claims OPEN reports', () => {
    const r = transitionReport(modeReport(), { type: 'CLAIM' }, modeModCtx());
    expect(r.state.status).toBe('IN_REVIEW');
    expect(r.state.assignedToId).toBe('m1');
  });

  it('rejects claim on non-OPEN and non-moderators', () => {
    expect(() => transitionReport(modeReport({ status: 'IN_REVIEW' }), { type: 'CLAIM' }, modeModCtx())).toThrow(/claimed/);
    expect(() => transitionReport(modeReport(), { type: 'CLAIM' }, modeUserCtx())).toThrow();
  });

  it('resolves and dismisses from OPEN or IN_REVIEW keeping assignee', () => {
    const a = transitionReport(modeReport(), { type: 'RESOLVE_ACTIONED' }, modeAdminCtx());
    expect(a.state).toMatchObject({ status: 'ACTIONED', assignedToId: 'a1', resolvedById: 'a1', resolvedAt: modeNow });
    expect(a.effects).toEqual([{ kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: 'l1' }]);
    const b = transitionReport(modeReport({ status: 'IN_REVIEW', assignedToId: 'm9' }), { type: 'RESOLVE_ACTIONED' }, modeModCtx());
    expect(b.state.assignedToId).toBe('m9');
    const c = transitionReport(modeReport(), { type: 'DISMISS' }, modeModCtx());
    expect(c.state.status).toBe('DISMISSED');
    expect(c.state.assignedToId).toBe('m1');
    const d = transitionReport(modeReport({ status: 'IN_REVIEW', assignedToId: 'm9' }), { type: 'DISMISS' }, modeModCtx());
    expect(d.state.assignedToId).toBe('m9');
  });

  it('rejects resolving already resolved reports', () => {
    expect(() => transitionReport(modeReport({ status: 'ACTIONED' }), { type: 'RESOLVE_ACTIONED' }, modeModCtx())).toThrow(/already resolved/);
    expect(() => transitionReport(modeReport({ status: 'DISMISSED' }), { type: 'DISMISS' }, modeModCtx())).toThrow(/already resolved/);
  });
});

describe('recordRiskSignalAndEvaluateQuarantine', () => {
  const modeSig = (over: Record<string, unknown> = {}) => ({
    id: 's1',
    targetType: 'LISTING' as const,
    targetId: 'l1',
    signalType: 'PRICE_ANOMALY' as never,
    score: 10,
    ...over,
  });

  it('records a low signal without quarantine', () => {
    const r = recordRiskSignalAndEvaluateQuarantine(modeSig({ details: { a: 1 } }), modeCtx({ requestId: 'x' }));
    expect(r.state.riskLevel).toBe('LOW');
    expect(r.state.details).toEqual({ a: 1 });
    expect(r.quarantined).toBe(false);
    expect(r.aggregateRiskLevel).toBe('LOW');
    expect(r.events).toHaveLength(1);
  });

  it('computes MEDIUM and aggregates existing scores', () => {
    const r = recordRiskSignalAndEvaluateQuarantine(modeSig({ score: 45.4, existingOpenSignalScores: [10] }), modeAdminCtx());
    expect(r.state.riskLevel).toBe('MEDIUM');
    expect(r.state.score).toBe(45);
    expect(r.aggregateRiskScore).toBe(49);
    expect(r.aggregateRiskLevel).toBe('MEDIUM');
  });

  it('quarantines active listings when score >= 80', () => {
    const r = recordRiskSignalAndEvaluateQuarantine(modeSig({ score: 90 }), modeModCtx());
    expect(r.state.riskLevel).toBe('HIGH');
    expect(r.quarantined).toBe(true);
    expect(r.effects[0]).toMatchObject({ kind: 'AUTO_QUARANTINE_LISTING', aggregateRiskScore: 90 });
    expect(r.events).toHaveLength(2);
  });

  it('breaches through forceAutoHold / verified reports with floor of 80', () => {
    const f = recordRiskSignalAndEvaluateQuarantine(
      modeSig({ forceAutoHold: true, currentListingStatus: 'ACTIVE' }),
      modeCtx({ requestId: 'z' }),
    );
    expect(f.quarantined).toBe(true);
    expect(f.aggregateRiskScore).toBe(10);
    expect(f.aggregateRiskLevel).toBe('HIGH');
    expect(f.effects[0]).toMatchObject({ aggregateRiskScore: 80 });
    const v = recordRiskSignalAndEvaluateQuarantine(modeSig({ distinctVerifiedReports24h: 3 }), modeCtx());
    expect(v.quarantined).toBe(true);
  });

  it('does not quarantine non-listings or non-active listings', () => {
    const u = recordRiskSignalAndEvaluateQuarantine(modeSig({ score: 95, targetType: 'USER' }), modeCtx());
    expect(u.quarantined).toBe(false);
    expect(u.events).toHaveLength(2);
    const p = recordRiskSignalAndEvaluateQuarantine(modeSig({ score: 95, currentListingStatus: 'SOLD' }), modeCtx());
    expect(p.quarantined).toBe(false);
    expect(p.effects).toHaveLength(0);
  });

  it('validates actor, score and clock', () => {
    expect(() => recordRiskSignalAndEvaluateQuarantine(modeSig(), modeCtx({ actorId: 'u', actorRole: 'USER' }))).toThrow(/SYSTEM_WORKER/);
    expect(() => recordRiskSignalAndEvaluateQuarantine(modeSig({ score: -1 }), modeCtx())).toThrow(/between 0 and 100/);
    expect(() => recordRiskSignalAndEvaluateQuarantine(modeSig({ score: 101 }), modeCtx())).toThrow(/between 0 and 100/);
    expect(() => recordRiskSignalAndEvaluateQuarantine(modeSig({ score: Number.NaN }), modeCtx())).toThrow(/between 0 and 100/);
    expect(() => recordRiskSignalAndEvaluateQuarantine(modeSig(), { now: new Date(Number.NaN) })).toThrow();
  });
});

describe('executeModerationAction', () => {
  const modeBase = { id: 'act1', reasonCode: 'HARASSMENT', targetOwnerId: 'owner' } as const;
  const modeListing = { ...modeBase, targetListingId: 'l1' } as const;
  const modeUser = { ...modeBase, targetUserId: 'tu' } as const;

  it('APPROVE', () => {
    const r = executeModerationAction({ ...modeListing, actionType: 'APPROVE', notes: ' n ' }, modeModCtx());
    expect(r.state).toMatchObject({ tier: 'TIER_1_NUDGE', notes: 'n', targetListingId: 'l1', targetUserId: null, moderatorId: 'm1' });
    expect(r.effects.map((e) => e.kind)).toEqual([
      'APPLY_LISTING_MODERATION',
      'RESOLVE_OPEN_REPORTS',
      'RESOLVE_OPEN_RISK_SIGNALS',
      'ENQUEUE_NOTIFICATION',
    ]);
    expect(r.events[0]?.type).toBe('ModerationActionRecorded');
  });

  it('REJECT with and without strike', () => {
    const a = executeModerationAction({ ...modeListing, actionType: 'REJECT' }, modeModCtx());
    expect(a.state.tier).toBe('TIER_1_NUDGE');
    expect(a.effects).toHaveLength(4);
    const b = executeModerationAction({ ...modeListing, actionType: 'REJECT', issueTier2Strike: true }, modeModCtx());
    expect(b.state.tier).toBe('TIER_2_STRIKE');
    expect(b.effects).toHaveLength(5);
  });

  it('REMOVE defaults to strike, can opt out', () => {
    const a = executeModerationAction({ ...modeListing, actionType: 'REMOVE' }, modeModCtx());
    expect(a.state.tier).toBe('TIER_2_STRIKE');
    expect(a.effects).toHaveLength(5);
    const b = executeModerationAction({ ...modeListing, actionType: 'REMOVE', issueTier2Strike: false }, modeModCtx());
    expect(b.effects).toHaveLength(4);
  });

  it('RESTORE is a counter action', () => {
    const r = executeModerationAction({ ...modeListing, actionType: 'RESTORE' }, modeModCtx());
    expect(r.state.tier).toBe('COUNTER_ACTION');
    expect(r.effects).toHaveLength(3);
  });

  it('WARN_USER', () => {
    const r = executeModerationAction({ ...modeUser, actionType: 'WARN_USER' }, modeModCtx());
    expect(r.state.tier).toBe('TIER_2_STRIKE');
    expect(r.effects[0]).toMatchObject({ trustScoreDelta: -15, strikeIncrement: 1 });
  });

  it('SUSPEND_USER tier 3 and tier 4', () => {
    const t3 = executeModerationAction({ ...modeUser, actionType: 'SUSPEND_USER', durationDays: 14 }, modeModCtx());
    expect(t3.state).toMatchObject({ tier: 'TIER_3_TEMP_SUSPEND', durationDays: 14 });
    expect(t3.effects[0]).toMatchObject({ trustScoreDelta: -25, retainBannedIdentityHash: false });
    const t4 = executeModerationAction({ ...modeUser, actionType: 'SUSPEND_USER', durationDays: null }, modeModCtx());
    expect(t4.state).toMatchObject({ tier: 'TIER_4_PERMANENT_BAN', durationDays: null });
    expect(t4.effects[0]).toMatchObject({ trustScoreDelta: -100, retainBannedIdentityHash: true });
    const t4u = executeModerationAction({ ...modeUser, actionType: 'SUSPEND_USER' }, modeModCtx());
    expect(t4u.state.tier).toBe('TIER_4_PERMANENT_BAN');
  });

  it('SUSPEND_USER rejects out-of-range durations', () => {
    for (const d of [6, 31, 10.5]) {
      expect(() => executeModerationAction({ ...modeUser, actionType: 'SUSPEND_USER', durationDays: d }, modeModCtx())).toThrow(/7..30/);
    }
    for (const d of [7, 30]) {
      expect(() => executeModerationAction({ ...modeUser, actionType: 'SUSPEND_USER', durationDays: d }, modeModCtx())).not.toThrow();
    }
  });

  it('UNSUSPEND_USER, including admin-only overturning of permanent ban', () => {
    const r = executeModerationAction({ ...modeUser, actionType: 'UNSUSPEND_USER' }, modeModCtx());
    expect(r.state.tier).toBe('COUNTER_ACTION');
    expect(r.effects).toHaveLength(2);
    const input = { ...modeUser, actionType: 'UNSUSPEND_USER' as const, isOverturningPermanentBan: true };
    expect(() => executeModerationAction(input, modeModCtx())).toThrow(/Admin/);
    expect(executeModerationAction(input, modeAdminCtx()).state.moderatorId).toBe('a1');
  });

  it('enforces authorization and validation', () => {
    expect(() => executeModerationAction({ ...modeListing, actionType: 'APPROVE' }, { now: new Date(Number.NaN) })).toThrow();
    expect(() => executeModerationAction({ ...modeListing, actionType: 'APPROVE' }, modeUserCtx())).toThrow();
    expect(() => executeModerationAction({ ...modeListing, actionType: 'APPROVE', targetOwnerId: 'm1' }, modeModCtx())).toThrow(/own account/);
    for (const role of ['MODERATOR', 'ADMIN'] as const) {
      expect(() => executeModerationAction({ ...modeUser, actionType: 'WARN_USER', targetUserRole: role }, modeModCtx())).toThrow(/Only an ADMIN/);
    }
    expect(executeModerationAction({ ...modeUser, actionType: 'WARN_USER', targetUserRole: 'MODERATOR' }, modeAdminCtx()).state.tier).toBe('TIER_2_STRIKE');
    expect(executeModerationAction({ ...modeUser, actionType: 'WARN_USER', targetUserRole: 'USER' }, modeModCtx()).state.tier).toBe('TIER_2_STRIKE');
    expect(() => executeModerationAction({ ...modeListing, actionType: 'APPROVE', reasonCode: '  ' }, modeModCtx())).toThrow(/reasonCode/);
    expect(() => executeModerationAction({ ...modeBase, actionType: 'APPROVE' }, modeModCtx())).toThrow(/targetListingId/);
    expect(() => executeModerationAction({ ...modeBase, actionType: 'APPROVE', targetListingId: null }, modeModCtx())).toThrow(/targetListingId/);
    expect(() => executeModerationAction({ ...modeBase, actionType: 'WARN_USER' }, modeModCtx())).toThrow(/targetUserId/);
    expect(() => executeModerationAction({ ...modeBase, actionType: 'WARN_USER', targetUserId: null }, modeModCtx())).toThrow(/targetUserId/);
  });

  it('includes requestId in event when provided', () => {
    const r = executeModerationAction({ ...modeListing, actionType: 'APPROVE' }, modeCtx({ actorId: 'm1', actorRole: 'MODERATOR', requestId: 'rq' }));
    expect(r.events[0]?.requestId).toBe('rq');
  });
});

describe('submitModerationAppeal', () => {
  const modeAction = {
    id: 'act1',
    moderatorId: 'm0',
    actionType: 'REMOVE' as const,
    tier: 'TIER_2_STRIKE' as const,
    createdAt: new Date(modeNow.getTime() - 86_400_000),
  };
  const modeInput = (over: Record<string, unknown> = {}) => ({
    id: 'ap1',
    moderationAction: modeAction,
    affectedOwnerId: 'owner',
    reasonText: '  this was a mistake  ',
    ...over,
  });
  const modeOwner = (status: 'ACTIVE' | 'SUSPENDED' | 'DELETED' = 'ACTIVE', extra: Partial<MachineContext> = {}) =>
    modeCtx({ actor: { kind: 'USER', userId: 'owner', userStatus: status }, ...extra });

  it('submits for active and suspended owners', () => {
    const r = submitModerationAppeal(modeInput(), modeOwner('SUSPENDED', { requestId: 'q' }));
    expect(r.state).toMatchObject({ status: 'SUBMITTED', reasonText: 'this was a mistake', isTier4PermanentBan: false, originalModeratorId: 'm0' });
    expect(r.events[0]?.type).toBe('ModerationAppealSubmitted');
    expect(r.events[0]?.requestId).toBe('q');
    const t4 = submitModerationAppeal(
      modeInput({ moderationAction: { ...modeAction, actionType: 'SUSPEND_USER', tier: 'TIER_4_PERMANENT_BAN' } }),
      modeOwner(),
    );
    expect(t4.state.isTier4PermanentBan).toBe(true);
    expect(t4.events[0]?.requestId).toBeUndefined();
  });

  it('allows submission exactly at window end but not after', () => {
    const edge = { ...modeAction, createdAt: new Date(modeNow.getTime() - 7 * 86_400_000) };
    expect(() => submitModerationAppeal(modeInput({ moderationAction: edge }), modeOwner())).not.toThrow();
    const late = { ...modeAction, createdAt: new Date(modeNow.getTime() - 7 * 86_400_000 - 1) };
    expect(() => submitModerationAppeal(modeInput({ moderationAction: late }), modeOwner())).toThrow(/closed/);
  });

  it('rejects invalid cases', () => {
    expect(() => submitModerationAppeal(modeInput(), { now: new Date(Number.NaN) })).toThrow();
    expect(() => submitModerationAppeal(modeInput(), modeCtx())).toThrow(/affected user/);
    expect(() => submitModerationAppeal(modeInput({ affectedOwnerId: 'x' }), modeOwner())).toThrow(/affected user/);
    expect(() => submitModerationAppeal(modeInput(), modeOwner('DELETED'))).toThrow(/affected user/);
    expect(() =>
      submitModerationAppeal(modeInput({ moderationAction: { ...modeAction, actionType: 'APPROVE' } }), modeOwner()),
    ).toThrow(/not eligible/);
    expect(() => submitModerationAppeal(modeInput({ hasExistingAppealForAction: true }), modeOwner())).toThrow(/already/);
    expect(() => submitModerationAppeal(modeInput({ reasonText: ' short ' }), modeOwner())).toThrow(/10 characters/);
  });

  it('exposes appealable action set', () => {
    expect([...APPEALABLE_MODERATION_ACTIONS].sort()).toEqual(['REJECT', 'REMOVE', 'SUSPEND_USER']);
  });
});

describe('transitionModerationAppeal', () => {
  it('claims SUBMITTED appeals', () => {
    const r = transitionModerationAppeal(modeAppeal(), { type: 'CLAIM' }, modeModCtx());
    expect(r.state).toMatchObject({ status: 'IN_REVIEW', reviewerId: 'm1' });
  });

  it('rejects claim of non-SUBMITTED appeals', () => {
    expect(() => transitionModerationAppeal(modeAppeal({ status: 'IN_REVIEW' }), { type: 'CLAIM' }, modeModCtx())).toThrow(/Cannot claim/);
  });

  it('enforces four-eyes and tier-4 admin-only', () => {
    expect(() => transitionModerationAppeal(modeAppeal(), { type: 'CLAIM' }, modeModCtx('m0'))).toThrow(/Four-eyes/);
    expect(() => transitionModerationAppeal(modeAppeal({ isTier4PermanentBan: true }), { type: 'CLAIM' }, modeModCtx())).toThrow(/Admin/);
    const r = transitionModerationAppeal(modeAppeal({ isTier4PermanentBan: true }), { type: 'CLAIM' }, modeAdminCtx());
    expect(r.state.reviewerId).toBe('a1');
    expect(() => transitionModerationAppeal(modeAppeal(), { type: 'CLAIM' }, modeUserCtx())).toThrow();
  });

  it('decides UPHELD from IN_REVIEW or SUBMITTED', () => {
    for (const status of ['IN_REVIEW', 'SUBMITTED'] as const) {
      const r = transitionModerationAppeal(modeAppeal({ status }), { type: 'DECIDE_UPHELD', decisionNote: ' ok ' }, modeModCtx());
      expect(r.state).toMatchObject({ status: 'UPHELD', decisionNote: 'ok', decidedAt: modeNow });
      expect(r.effects).toEqual([{ kind: 'ENQUEUE_NOTIFICATION', userId: 'owner', notificationType: 'SYSTEM' }]);
    }
  });

  it('rejects deciding upheld on closed appeal or blank note', () => {
    expect(() => transitionModerationAppeal(modeAppeal({ status: 'UPHELD' }), { type: 'DECIDE_UPHELD', decisionNote: 'x' }, modeModCtx())).toThrow(/Cannot decide/);
    expect(() => transitionModerationAppeal(modeAppeal(), { type: 'DECIDE_UPHELD', decisionNote: '  ' }, modeModCtx())).toThrow(/decisionNote/);
  });

  it('decides OVERTURNED with inverse action per original type', () => {
    const listing = transitionModerationAppeal(
      modeAppeal({ status: 'IN_REVIEW' }),
      { type: 'DECIDE_OVERTURNED', counterActionId: 'c1', decisionNote: ' fine ' },
      modeCtx({ actorId: 'm1', actorRole: 'MODERATOR', requestId: 'rq' }),
    );
    expect(listing.state).toMatchObject({ status: 'OVERTURNED', decisionNote: 'fine' });
    expect(listing.events[0]).toMatchObject({ aggregateId: 'c1', payload: { actionType: 'RESTORE' }, requestId: 'rq' });
    expect(listing.effects[0]).toMatchObject({ notificationType: 'LISTING_APPROVED' });

    const user = transitionModerationAppeal(
      modeAppeal({ originalActionType: 'SUSPEND_USER' }),
      { type: 'DECIDE_OVERTURNED', counterActionId: 'c2', decisionNote: 'ok' },
      modeModCtx(),
    );
    expect(user.events[0]).toMatchObject({ payload: { actionType: 'UNSUSPEND_USER' } });
    expect(user.events[0]?.requestId).toBeUndefined();
    expect(user.effects[0]).toMatchObject({ notificationType: 'SYSTEM' });
  });

  it('rejects overturning closed appeal or blank note', () => {
    expect(() =>
      transitionModerationAppeal(modeAppeal({ status: 'OVERTURNED' }), { type: 'DECIDE_OVERTURNED', counterActionId: 'c', decisionNote: 'x' }, modeModCtx()),
    ).toThrow(/Cannot decide/);
    expect(() =>
      transitionModerationAppeal(modeAppeal(), { type: 'DECIDE_OVERTURNED', counterActionId: 'c', decisionNote: ' ' }, modeModCtx()),
    ).toThrow(/decisionNote/);
  });
});
