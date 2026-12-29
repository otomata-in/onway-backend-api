import { describe, expect, it, vi } from 'vitest';
import type { SearchP1Result } from '@sellox/db';
import { isDomainError } from '../errors/DomainError.js';
import type { SavedSearchSnapshot, WatchSnapshot } from '../machines/alertMachine.js';
import type { ConversationSnapshot } from '../machines/conversationMachine.js';
import type { ModerationActionSnapshot, ReportSnapshot } from '../machines/moderationMachine.js';
import type { MachineContext } from '../machines/types.js';
import {
  AlertService,
  type AlertRepository,
  type AlertTx,
} from '../services/alertService.js';
import {
  ConversationService,
  type ConversationListingContext,
  type ConversationRepository,
  type ConversationTx,
  type PersistedMessageRecord,
} from '../services/conversationService.js';
import {
  ModerationService,
  type ModerationRepository,
  type ModerationTx,
} from '../services/moderationService.js';
import { composeP1SearchQuery, SearchService } from '../services/searchService.js';

const NOW = new Date('2026-04-01T10:00:00.000Z');
const OLD_ACCOUNT = new Date('2025-01-01T00:00:00.000Z');

function userCtx(
  userId: string,
  overrides: Partial<NonNullable<MachineContext['actor']>> = {},
): MachineContext {
  return {
    now: NOW,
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

describe('SearchService (P1-DOM-03)', () => {
  it('composes NL query facets beneath explicit caller filters and forwards to executor', async () => {
    const emptyResult: SearchP1Result = {
      items: [],
      nextCursor: null,
      hasMore: false,
      totalApprox: 0,
    };
    const executor = { search: vi.fn(async () => emptyResult) };
    const service = new SearchService(executor);

    const res = await service.search({
      queryText: '2bhk flat rent kazhakkoottam under 15k',
      priceMax: 18_000, // explicit caller filter wins over NL 15k
      limit: 15,
    });

    expect(res.composedQuery.usedNlParser).toBe(true);
    expect(res.composedQuery.searchInput.priceMax).toBe(18_000);
    expect(res.composedQuery.searchInput.limit).toBe(15);
    expect(res.composedQuery.searchInput.modeKey).toBe('real_estate');
    expect(res.composedQuery.searchInput.listingType).toBe('RENT');
    expect(executor.search).toHaveBeenCalledTimes(1);
  });

  it('skips NL parser on empty query text', () => {
    const composed = composeP1SearchQuery({ queryText: '   ', modeKey: 'motors' });
    expect(composed.usedNlParser).toBe(false);
    expect(composed.searchInput.queryText).toBe('');
    expect(composed.searchInput.modeKey).toBe('motors');
  });
});

describe('ConversationService (P1-DOM-03)', () => {
  class FakeConversationRepo implements ConversationRepository {
    public listing: ConversationListingContext = {
      id: 'lst-1',
      sellerId: 'seller-1',
      status: 'ACTIVE',
    };
    public conversations = new Map<string, ConversationSnapshot>();
    public messages: PersistedMessageRecord[] = [];
    public blocked = false;
    public chatsStartedToday = 0;
    public msgsSentLastMin = 0;
    public chatsCountIncrements = 0;

    public async runInTransaction<T>(fn: (tx: ConversationTx) => Promise<T>): Promise<T> {
      const tx: ConversationTx = {
        findListingContext: async (id) => (id === this.listing.id ? this.listing : null),
        findConversationByListingAndBuyer: async (listingId, buyerId) =>
          [...this.conversations.values()].find(
            (c) => c.listingId === listingId && c.buyerId === buyerId,
          ) ?? null,
        findConversationForUpdate: async (id) => this.conversations.get(id) ?? null,
        hasActiveBlockBetween: async () => this.blocked,
        countNewConversationsStartedSince: async () => this.chatsStartedToday,
        countMessagesSentSince: async () => this.msgsSentLastMin,
        findMessageByClientMsgId: async (convId, clientMsgId) =>
          this.messages.find((m) => m.conversationId === convId && m.clientMsgId === clientMsgId) ??
          null,
        createConversation: async (snap) => {
          this.conversations.set(snap.id, snap);
          return snap;
        },
        updateConversationWithCas: async (id, expectedVersion, next) => {
          const cur = this.conversations.get(id);
          if (!cur || cur.version !== expectedVersion) return null;
          this.conversations.set(id, next);
          return next;
        },
        createMessage: async (rec) => {
          this.messages.push(rec);
          return rec;
        },
        incrementListingChatsCount: async () => {
          this.chatsCountIncrements += 1;
        },
      };
      return fn(tx);
    }
  }

  it('enforces phoneVerified, not-owner, not-blocked, and 20/day <7d cap on startOrGetConversation', async () => {
    const repo = new FakeConversationRepo();
    const service = new ConversationService({ repo, generateId: () => 'conv-1' });

    // Unverified phone rejected
    await expect(
      service.startOrGetConversation(
        { listingId: 'lst-1', buyerId: 'buyer-1' },
        userCtx('buyer-1', { phoneVerified: false }),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'FORBIDDEN');

    // Owner cannot message self
    await expect(
      service.startOrGetConversation(
        { listingId: 'lst-1', buyerId: 'seller-1' },
        userCtx('seller-1'),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'FORBIDDEN');

    // Active block rejected
    repo.blocked = true;
    await expect(
      service.startOrGetConversation(
        { listingId: 'lst-1', buyerId: 'buyer-1' },
        userCtx('buyer-1'),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'FORBIDDEN');
    repo.blocked = false;

    // <7d account at 20 chats/day rejected
    repo.chatsStartedToday = 20;
    const youngCtx = userCtx('buyer-1', {
      accountCreatedAt: new Date(NOW.getTime() - 2 * 86_400_000),
    });
    await expect(
      service.startOrGetConversation({ listingId: 'lst-1', buyerId: 'buyer-1' }, youngCtx),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'QUOTA_EXCEEDED');

    // Succeeds when allowed
    repo.chatsStartedToday = 5;
    const started = await service.startOrGetConversation(
      {
        listingId: 'lst-1',
        buyerId: 'buyer-1',
        initialMessage: { messageId: 'msg-1', body: 'Is this available?', clientMsgId: 'c-1' },
      },
      youngCtx,
    );
    expect(started.created).toBe(true);
    expect(started.message?.body).toBe('Is this available?');
    expect(repo.chatsCountIncrements).toBe(1);

    // Idempotent second call returns existing thread
    const replay = await service.startOrGetConversation(
      { listingId: 'lst-1', buyerId: 'buyer-1' },
      youngCtx,
    );
    expect(replay.created).toBe(false);
    expect(replay.conversation.id).toBe(started.conversation.id);
  });

  it('commits messages with clientMsgId dedup and enforces 60/min rate limit', async () => {
    const repo = new FakeConversationRepo();
    let idSeq = 0;
    const service = new ConversationService({ repo, generateId: () => `id-${++idSeq}` });

    const { conversation } = await service.startOrGetConversation(
      { listingId: 'lst-1', buyerId: 'buyer-1' },
      userCtx('buyer-1'),
    );

    const msg1 = await service.sendMessage(
      { conversationId: conversation.id, body: 'Hello!', clientMsgId: 'dup-key' },
      userCtx('buyer-1'),
    );
    expect(msg1.created).toBe(true);

    // Dedup replay
    const msg1Replay = await service.sendMessage(
      { conversationId: conversation.id, body: 'Hello!', clientMsgId: 'dup-key' },
      userCtx('buyer-1'),
    );
    expect(msg1Replay.created).toBe(false);
    expect(msg1Replay.message?.id).toBe(msg1.message?.id);

    // 60/min rate limit
    repo.msgsSentLastMin = 60;
    await expect(
      service.sendMessage(
        { conversationId: conversation.id, body: 'Too fast' },
        userCtx('buyer-1'),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'RATE_LIMITED');
  });
});

describe('AlertService (P1-DOM-03)', () => {
  class FakeAlertRepo implements AlertRepository {
    public watches = new Map<string, WatchSnapshot>();
    public savedSearches = new Map<string, SavedSearchSnapshot>();
    public savesDelta = 0;
    public activeSavedSearchCount = 0;

    public async runInTransaction<T>(fn: (tx: AlertTx) => Promise<T>): Promise<T> {
      const tx: AlertTx = {
        findListingForWatch: async (id) => ({
          id,
          sellerId: 'seller-1',
          status: 'ACTIVE',
          priceInr: 50_000,
        }),
        hasActiveBlockBetween: async () => false,
        findWatch: async (u, l) => this.watches.get(`${u}:${l}`) ?? null,
        createWatch: async (snap) => {
          this.watches.set(`${snap.userId}:${snap.listingId}`, snap);
          return snap;
        },
        deleteWatch: async (u, l) => this.watches.delete(`${u}:${l}`),
        incrementListingSavesCount: async (_id, delta) => {
          this.savesDelta += delta;
        },
        countActiveSavedSearches: async () => this.activeSavedSearchCount,
        findSavedSearchById: async (id) => this.savedSearches.get(id) ?? null,
        createSavedSearch: async (snap) => {
          this.savedSearches.set(snap.id, snap);
          return snap;
        },
        updateSavedSearch: async (snap) => {
          this.savedSearches.set(snap.id, snap);
          return snap;
        },
      };
      return fn(tx);
    }
  }

  it('adds/removes watches idempotently and updates saves counter', async () => {
    const repo = new FakeAlertRepo();
    const service = new AlertService({ repo });

    const added = await service.addWatch({ userId: 'buyer-1', listingId: 'lst-1' }, userCtx('buyer-1'));
    expect(added.created).toBe(true);
    expect(added.watch.priceAtWatchInr).toBe(50_000);
    expect(repo.savesDelta).toBe(1);

    const dup = await service.addWatch({ userId: 'buyer-1', listingId: 'lst-1' }, userCtx('buyer-1'));
    expect(dup.created).toBe(false);
    expect(repo.savesDelta).toBe(1);

    const removed = await service.removeWatch('buyer-1', 'lst-1', userCtx('buyer-1'));
    expect(removed.removed).toBe(true);
    expect(repo.savesDelta).toBe(0);
  });

  it('enforces 25 free / 100 pro saved-search caps and pause/resume/delete lifecycle', async () => {
    const repo = new FakeAlertRepo();
    const service = new AlertService({ repo, generateId: () => 'ss-1' });

    repo.activeSavedSearchCount = 25;
    await expect(
      service.createSavedSearch(
        {
          userId: 'buyer-1',
          name: 'TVM Phones',
          centerLat: 8.5581,
          centerLng: 76.8816,
          radiusKm: 5,
          quotaTier: 'FREE',
        },
        userCtx('buyer-1'),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'QUOTA_EXCEEDED');

    const created = await service.createSavedSearch(
      {
        userId: 'buyer-1',
        name: 'TVM Phones',
        centerLat: 8.5581,
        centerLng: 76.8816,
        radiusKm: 5,
        quotaTier: 'PRO',
      },
      userCtx('buyer-1', { isPro: true }),
    );
    expect(created.isPaused).toBe(false);

    const paused = await service.pauseSavedSearch(created.id, userCtx('buyer-1'));
    expect(paused.isPaused).toBe(true);

    repo.activeSavedSearchCount = 10;
    const resumed = await service.resumeSavedSearch(created.id, userCtx('buyer-1'));
    expect(resumed.isPaused).toBe(false);

    const deleted = await service.deleteSavedSearch(created.id, userCtx('buyer-1'));
    expect(deleted.deletedAt).not.toBeNull();
  });
});

describe('ModerationService (P1-DOM-03)', () => {
  class FakeModerationRepo implements ModerationRepository {
    public reports = new Map<string, ReportSnapshot>();
    public audits: ModerationActionSnapshot[] = [];
    public listingStatuses = new Map<string, string>();
    public resolvedSignals: string[] = [];
    public quarantined: string[] = [];
    public priorVerifiedHighSev = 0;

    public async runInTransaction<T>(fn: (tx: ModerationTx) => Promise<T>): Promise<T> {
      const tx: ModerationTx = {
        hasRecentReportByUser: async () => false,
        countReportsSubmittedSince: async () => 0,
        countDistinctVerifiedHighSevReportersSince: async () => this.priorVerifiedHighSev,
        createReport: async (snap) => {
          this.reports.set(snap.id, snap);
          return snap;
        },
        findReportById: async (id) => this.reports.get(id) ?? null,
        updateReport: async (snap) => {
          this.reports.set(snap.id, snap);
          return snap;
        },
        createModerationActionAudit: async (action) => {
          this.audits.push(action);
          return action;
        },
        resolveOpenReportsForTarget: async (_t, targetId, resolution, resolvedById, resolvedAt) => {
          let count = 0;
          for (const [id, r] of this.reports.entries()) {
            if (r.targetId === targetId && (r.status === 'OPEN' || r.status === 'IN_REVIEW')) {
              this.reports.set(id, { ...r, status: resolution, resolvedById, resolvedAt });
              count += 1;
            }
          }
          return count;
        },
        resolveOpenRiskSignalsForTarget: async (targetId) => {
          this.resolvedSignals.push(targetId);
        },
        quarantineListing: async (listingId) => {
          this.quarantined.push(listingId);
          this.listingStatuses.set(listingId, 'PENDING_REVIEW');
        },
        applyListingModerationStatus: async (listingId, actionType) => {
          this.listingStatuses.set(listingId, actionType === 'APPROVE' ? 'ACTIVE' : actionType);
        },
        applyUserEnforcement: async () => {},
      };
      return fn(tx);
    }
  }

  it('auto-quarantines on 3rd verified high-severity report and atomically writes ModerationAction audit + resolves report', async () => {
    const repo = new FakeModerationRepo();
    repo.priorVerifiedHighSev = 2;
    const service = new ModerationService({ repo, generateId: () => 'mod-1' });

    const rep = await service.submitUserReport(
      {
        id: 'rep-1',
        reporterId: 'reporter-3',
        targetType: 'LISTING',
        targetId: 'lst-scam',
        targetOwnerId: 'seller-bad',
        reason: 'SCAM',
        currentListingStatus: 'ACTIVE',
      },
      userCtx('reporter-3'),
    );
    expect(rep.quarantined).toBe(true);
    expect(repo.quarantined).toEqual(['lst-scam']);

    // Non-moderator cannot execute moderation action
    await expect(
      service.applyModerationAction(
        {
          reportId: 'rep-1',
          actionType: 'REMOVE',
          reasonCode: 'SCAM_ADVANCE_PAYMENT',
          targetType: 'LISTING',
          targetId: 'lst-scam',
          targetListingId: 'lst-scam',
          targetOwnerId: 'seller-bad',
        },
        userCtx('regular-user'),
      ),
    ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.code === 'FORBIDDEN');

    const modCtx: MachineContext = {
      now: NOW,
      actorId: 'mod-user',
      actor: {
        kind: 'MODERATOR',
        userId: 'mod-user',
        role: 'MODERATOR',
        userStatus: 'ACTIVE',
        phoneVerified: true,
      },
    };

    const actionRes = await service.applyModerationAction(
      {
        reportId: 'rep-1',
        actionType: 'REMOVE',
        reasonCode: 'SCAM_ADVANCE_PAYMENT',
        targetType: 'LISTING',
        targetId: 'lst-scam',
        targetListingId: 'lst-scam',
        targetOwnerId: 'seller-bad',
      },
      modCtx,
    );

    expect(actionRes.action.actionType).toBe('REMOVE');
    expect(actionRes.resolvedReport?.status).toBe('ACTIONED');
    expect(repo.audits).toHaveLength(1);
    expect(repo.resolvedSignals).toContain('lst-scam');
    expect(repo.listingStatuses.get('lst-scam')).toBe('REMOVE');
  });

  it('hides listing for reporter, creates system ModerationAction on quarantine, and auto-suspends seller on 3rd strike', async () => {
    const hidden: string[] = [];
    const riskSignals: Array<{ targetId: string; riskLevel: string; score: number }> = [];
    const systemActions: Array<{ id: string; actionType: string; reasonCode: string }> = [];
    const strikes: Array<{ userId: string; reasonCode: string; expiresAt: Date }> = [];
    const suspendedUsers: Array<{ userId: string; reason: string }> = [];

    let idSeq = 1;
    const repo: ModerationRepository = {
      async runInTransaction(fn) {
        const tx: ModerationTx = {
          hasRecentReportByUser: async () => false,
          countReportsSubmittedSince: async () => 0,
          countDistinctVerifiedHighSevReportersSince: async () => 0,
          createReport: async (snap) => snap,
          findReportById: async () => null,
          updateReport: async (snap) => snap,
          createModerationActionAudit: async (action) => action,
          resolveOpenReportsForTarget: async () => 0,
          resolveOpenRiskSignalsForTarget: async () => {},
          quarantineListing: async () => {},
          applyListingModerationStatus: async () => {},
          applyUserEnforcement: async () => {},
          hideListingForUser: async (userId, listingId) => {
            hidden.push(`${userId}:${listingId}`);
          },
          getListingModerationContext: async () => ({
            sellerId: 'seller-new',
            title: 'Suspicious Phone',
            status: 'ACTIVE',
            sellerCreatedAt: new Date(NOW.getTime() - 12 * 3_600_000),
            sellerTrustScore: 30,
            sellerGovtIdVerified: false,
          }),
          getPriorDistinctReportersSince: async () => [],
          createRiskSignal: async (s) => {
            riskSignals.push({ targetId: s.targetId, riskLevel: s.riskLevel, score: s.score });
          },
          createSystemModerationAction: async (a) => {
            systemActions.push({ id: a.id, actionType: a.actionType, reasonCode: a.reasonCode });
            return a.id;
          },
          createUserStrike: async (st) => {
            strikes.push({ userId: st.userId, reasonCode: st.reasonCode, expiresAt: st.expiresAt });
          },
          countActiveUserStrikes: async (userId, now) =>
            strikes.filter((s) => s.userId === userId && s.expiresAt > now).length,
          autoSuspendUserForStrikes: async (s) => {
            suspendedUsers.push({ userId: s.userId, reason: s.reason });
          },
        };
        return fn(tx);
      },
    };

    const service = new ModerationService({ repo, generateId: () => `gen-${idSeq++}` });

    const rep = await service.submitUserReport(
      {
        id: 'rep-new-seller',
        reporterId: 'reporter-1',
        targetType: 'LISTING',
        targetId: 'lst-1',
        targetOwnerId: 'seller-new',
        reason: 'OFFENSIVE',
      },
      userCtx('reporter-1'),
    );

    expect(rep.hiddenForReporter).toBe(true);
    expect(rep.quarantined).toBe(true);
    expect(rep.quarantineReason).toBe('SINGLE_SEVERE_REPORT_NEW_SELLER');
    expect(rep.moderationActionId).toBe('gen-1');
    expect(rep.listingOwnerId).toBe('seller-new');
    expect(rep.listingTitle).toBe('Suspicious Phone');
    expect(hidden).toEqual(['reporter-1:lst-1']);
    expect(riskSignals).toEqual([{ targetId: 'lst-1', riskLevel: 'HIGH', score: 80 }]);
    expect(systemActions).toEqual([
      { id: 'gen-1', actionType: 'REJECT', reasonCode: 'SINGLE_SEVERE_REPORT_NEW_SELLER' },
    ]);

    const modCtx: MachineContext = {
      now: NOW,
      actorId: 'mod-1',
      actor: {
        kind: 'MODERATOR',
        userId: 'mod-1',
        role: 'MODERATOR',
        userStatus: 'ACTIVE',
        phoneVerified: true,
      },
    };

    for (let i = 1; i <= 3; i += 1) {
      await service.applyModerationAction(
        {
          actionType: 'REMOVE',
          reasonCode: 'PROHIBITED_CONTENT',
          targetType: 'LISTING',
          targetId: `lst-${i}`,
          targetListingId: `lst-${i}`,
          targetOwnerId: 'seller-new',
        },
        modCtx,
      );
    }

    expect(strikes).toHaveLength(3);
    expect(suspendedUsers).toEqual([
      { userId: 'seller-new', reason: '3 confirmed policy strikes within 60 days' },
    ]);
  });
});
