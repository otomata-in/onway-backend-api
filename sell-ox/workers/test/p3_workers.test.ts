import type { NotificationPushJobPayload } from '@sellox/contracts/core';
import { describe, expect, it, vi } from 'vitest';
import { createMockFcmTransport } from '../src/lib/fcmTransport.js';
import { createInMemoryWorkerRedis } from '../src/lib/redis.js';
import { createRecordingSocketEmitter } from '../src/lib/socket-emitter.js';
import {
  type AutoAnswerQaQuestionContext,
  type CreateQaNotificationInput,
  type PersistAutoAnswerInput,
  processAutoAnswerQaJob,
} from '../src/processors/autoAnswerQa.js';
import {
  inspectKycRecordForRawGovtId,
  type KycVerificationRow,
  processKycRetentionJob,
} from '../src/processors/kycRetention.js';
import { processNotificationsPushJob } from '../src/processors/notificationsPush.js';
import {
  assertZeroCoordinatesInPayload,
  type CreateVisitReminderNotificationInput,
  processVisitReminderJob,
  type UpcomingVisitRow,
} from '../src/processors/visitReminder.js';
import {
  KYC_RETENTION_CRON_PATTERN,
  KYC_RETENTION_QUEUE_NAME,
  KYC_RETENTION_SCHEDULER_ID,
  PHASE3_SCHEDULER_SPECS,
  registerAllPhase3Schedulers,
  VISIT_REMINDER_CRON_PATTERN,
  VISIT_REMINDER_QUEUE_NAME,
  VISIT_REMINDER_SCHEDULER_ID,
} from '../src/schedulers/index.js';

const LISTING_ID = '11111111-1111-4111-8111-111111111111';
const BUYER_ID = '22222222-2222-4222-8222-222222222222';
const SELLER_ID = '33333333-3333-4333-8333-333333333333';
const CONV_ID = '44444444-4444-4444-8444-444444444444';
const VISIT_CONFIRMED_ID = '55555555-5555-4555-8555-555555555551';
const VISIT_PROPOSED_ID = '55555555-5555-4555-8555-555555555552';
const VISIT_CANCELLED_ID = '55555555-5555-4555-8555-555555555553';
const VISIT_RESCHEDULED_ID = '55555555-5555-4555-8555-555555555554';
const SAFE_SPOT_ID = '66666666-6666-4666-8666-666666666666';
const QUESTION_ID_FACTUAL = '77777777-7777-4777-8777-777777777771';
const QUESTION_ID_PRICE = '77777777-7777-4777-8777-777777777772';
const QUESTION_ID_ML = '77777777-7777-4777-8777-777777777773';
const KYC_EXPIRED_ID = '88888888-8888-4888-8888-888888888881';
const KYC_DELETED_USER_ID = '88888888-8888-4888-8888-888888888882';
const KYC_CLEAN_VERIFIED_ID = '88888888-8888-4888-8888-888888888883';
const KYC_LEAKED_RAW_ID = '88888888-8888-4888-8888-888888888884';
const DELETED_USER_ID = '99999999-9999-4999-8999-999999999999';

const UUID_COUNTER_PREFIX = 'aaaaaaaa-aaaa-4aaa-8aaa-';
function makeNotifUuid(n: number): string {
  return `${UUID_COUNTER_PREFIX}${String(n).padStart(12, '0')}`;
}

describe('P3-WRK-01: visitReminder (-2h VISIT_REMINDER processor)', () => {
  const now = new Date('2026-12-22T10:00:00.000Z'); // 15:30 IST
  const in95Min = new Date(now.getTime() + 95 * 60_000); // 17:05 IST (within -2h window)

  const baseConfirmedVisit: UpcomingVisitRow = {
    id: VISIT_CONFIRMED_ID,
    conversationId: CONV_ID,
    listingId: LISTING_ID,
    listingTitle: 'iPhone 15 Pro 256GB',
    localityName: 'Kakkanad Infopark',
    localityNameMl: 'കാക്കനാട് ഇൻഫോപാർക്ക്',
    buyerId: BUYER_ID,
    buyerLanguage: 'en',
    sellerId: SELLER_ID,
    sellerLanguage: 'ml',
    status: 'CONFIRMED',
    scheduledAt: in95Min,
    safeMeetSpot: {
      id: SAFE_SPOT_ID,
      nameEn: 'Infopark Main Gate Police Aid Post',
      nameMl: 'ഇൻഫോപാർക്ക് മെയിൻ ഗേറ്റ് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
      lat: 10.010412,
      lng: 76.361829,
    },
    exactLocationRevealed: true,
    revealedPoint: { lat: 10.012345, lng: 76.365432 },
    listingExactLat: 10.012345,
    listingExactLng: 76.365432,
    reminderSentAt: null,
  };

  it('delivers localized en/ml -2h VISIT_REMINDER to buyer & seller on CONFIRMED visits, skips PROPOSED/CANCELLED/RESCHEDULED, and emits zero exact GPS coordinates', async () => {
    const createdNotifs: CreateVisitReminderNotificationInput[] = [];
    const pushPayloads: NotificationPushJobPayload[] = [];
    const seenDedupKeys = new Set<string>();
    const markedVisits = new Set<string>();
    const recordingSocket = createRecordingSocketEmitter();
    let seq = 0;

    const candidates: UpcomingVisitRow[] = [
      baseConfirmedVisit,
      {
        ...baseConfirmedVisit,
        id: VISIT_PROPOSED_ID,
        status: 'PROPOSED',
      },
      {
        ...baseConfirmedVisit,
        id: VISIT_CANCELLED_ID,
        status: 'CANCELLED',
      },
      {
        ...baseConfirmedVisit,
        id: VISIT_RESCHEDULED_ID,
        status: 'RESCHEDULED',
      },
    ];

    const repo = {
      async findUpcomingConfirmedVisits() {
        return candidates;
      },
      async markVisitReminderSent({ visitId }: { readonly visitId: string }) {
        if (markedVisits.has(visitId)) {
          return false;
        }
        markedVisits.add(visitId);
        return true;
      },
      async createNotification(input: CreateVisitReminderNotificationInput) {
        const compositeKey = `${input.userId}::${input.dedupKey}`;
        if (seenDedupKeys.has(compositeKey)) {
          return { id: makeNotifUuid(999), deduplicated: true };
        }
        seenDedupKeys.add(compositeKey);
        createdNotifs.push(input);
        seq += 1;
        return { id: makeNotifUuid(seq) };
      },
    };

    const res = await processVisitReminderJob(
      { scheduledAtIso: now.toISOString() },
      {
        repo,
        enqueuePush: async (payload) => {
          pushPayloads.push(payload);
        },
        socketEmitter: recordingSocket.emitter,
        now: () => now,
      },
    );

    expect(res).toEqual({
      mode: 'SWEEP',
      scannedCount: 4,
      remindedVisitsCount: 1,
      skippedNonConfirmedCount: 3,
      skippedOutOfWindowCount: 0,
      deduplicatedVisitsCount: 0,
      deduplicatedNotificationsCount: 0,
      notificationsCreated: 2,
      pushJobsEnqueued: 2,
      socketEventsEmitted: 2,
    });

    // Verify buyer ('en') and seller ('ml') notifications
    expect(createdNotifs).toHaveLength(2);
    const buyerNotif = createdNotifs.find((n) => n.userId === BUYER_ID);
    const sellerNotif = createdNotifs.find((n) => n.userId === SELLER_ID);
    expect(buyerNotif).toBeDefined();
    expect(sellerNotif).toBeDefined();
    expect(buyerNotif?.title).toBe('Upcoming meet-up in 2 hours');
    expect(buyerNotif?.body).toContain('iPhone 15 Pro 256GB');
    expect(buyerNotif?.body).toContain('Infopark Main Gate Police Aid Post');
    expect(sellerNotif?.title).toBe('2 മണിക്കൂറിനുള്ളിൽ കൂടിക്കാഴ്ച');
    expect(sellerNotif?.body).toContain('ഇൻഫോപാർക്ക് മെയിൻ ഗേറ്റ് പോലീസ് എയ്ഡ് പോസ്റ്റ്');

    // Run both enqueued push payloads through the real notificationsPush processor + mock FCM
    // to verify end-to-end FCM payloads contain localized copy and ZERO GPS coordinates
    const mockFcm = createMockFcmTransport();
    for (const pushJob of pushPayloads) {
      const serialized = JSON.stringify(pushJob);
      expect(serialized).not.toContain('10.010412');
      expect(serialized).not.toContain('76.361829');
      expect(serialized).not.toContain('10.012345');
      expect(serialized).not.toContain('76.365432');
      expect(serialized).not.toMatch(/"(?:lat|lng|latitude|longitude|point|revealedPoint)"/i);

      await processNotificationsPushJob(pushJob, {
        fcm: mockFcm,
        now: () => now,
        repo: {
          async getUserLanguage(uid) {
            return uid === SELLER_ID ? 'ml' : 'en';
          },
          async listActiveDeviceTokens(uid) {
            return [{ id: `dev-${uid}`, token: `tok-${uid}` }];
          },
          async deleteDeviceTokens() {
            return 0;
          },
        },
      });
    }

    expect(mockFcm.sent).toHaveLength(2);
    expect(mockFcm.sent[0]?.title).toBe('Upcoming meet-up in 2 hours');
    expect(mockFcm.sent[1]?.title).toBe('2 മണിക്കൂറിനുള്ളിൽ കൂടിക്കാഴ്ച');
    for (const fcmMsg of mockFcm.sent) {
      const raw = JSON.stringify(fcmMsg);
      expect(raw).not.toContain('10.010412');
      expect(raw).not.toContain('10.012345');
      expect(raw).not.toContain('76.361829');
      expect(raw).not.toContain('76.365432');
    }

    // Re-running the sweep deduplicates via markVisitReminderSent / reminderSentAt (zero duplicate pushes)
    const secondRun = await processVisitReminderJob(
      { scheduledAtIso: now.toISOString() },
      {
        repo,
        enqueuePush: async (payload) => {
          pushPayloads.push(payload);
        },
        now: () => now,
      },
    );
    expect(secondRun.remindedVisitsCount).toBe(0);
    expect(secondRun.deduplicatedVisitsCount).toBe(1);
    expect(pushPayloads).toHaveLength(2);
  });

  it('scrubs accidental decimal coordinates typed into customPlace and rejects coordinate keys in payload guard', async () => {
    const pushPayloads: NotificationPushJobPayload[] = [];
    let seq = 10;

    const customCoordVisit: UpcomingVisitRow = {
      ...baseConfirmedVisit,
      id: '55555555-5555-4555-8555-555555555559',
      safeMeetSpot: null,
      customPlace: 'Near Lulu Mall Metro Gate 10.027412, 76.308195',
    };

    const res = await processVisitReminderJob(
      { scheduledAtIso: now.toISOString() },
      {
        now: () => now,
        enqueuePush: async (p) => {
          pushPayloads.push(p);
        },
        repo: {
          async findUpcomingConfirmedVisits() {
            return [customCoordVisit];
          },
          async createNotification() {
            seq += 1;
            return { id: makeNotifUuid(seq) };
          },
        },
      },
    );

    expect(res.pushJobsEnqueued).toBe(2);
    const serialized = JSON.stringify(pushPayloads);
    expect(serialized).toContain('Near Lulu Mall Metro Gate');
    expect(serialized).not.toContain('10.027412');
    expect(serialized).not.toContain('76.308195');

    expect(() =>
      assertZeroCoordinatesInPayload({ lat: 10.012345, lng: 76.365432 }, 'unit-test'),
    ).toThrow(/Privacy violation/);
  });
});

describe('P3-WRK-01: autoAnswerQa (grounded factual auto-reply vs routeToHumanSeller)', () => {
  const now = new Date('2026-12-22T11:00:00.000Z');

  const baseQuestionContext: AutoAnswerQaQuestionContext = {
    questionId: QUESTION_ID_FACTUAL,
    listingId: LISTING_ID,
    listingTitle: 'iPhone 15 Pro 256GB Natural Titanium',
    sellerId: SELLER_ID,
    sellerLanguage: 'en',
    autoAnswerQaEnabled: true,
    askerId: BUYER_ID,
    askerDisplayName: 'Rahul Menon',
    askerLanguage: 'en',
    question: 'Is the original bill available and what is the battery health?',
    attributes: {
      bill_available: true,
      battery_health_pct: 94,
      storage_gb: 256,
    },
    condition: 'LIKE_NEW',
    localityName: 'Kakkanad',
    localityNameMl: 'കാക്കനാട്',
    listingType: 'SALE',
    categoryKey: 'gadgets.mobile',
    modeKey: 'gadgets',
  };

  it('persists attributed factual answer (isAutoAnswered: true) and notifies buyer in en and ml when grounded', async () => {
    const savedAnswers: PersistAutoAnswerInput[] = [];
    const notifications: CreateQaNotificationInput[] = [];
    const pushJobs: NotificationPushJobPayload[] = [];
    let seq = 100;

    // 1. English factual question
    const enRes = await processAutoAnswerQaJob(
      { questionId: QUESTION_ID_FACTUAL, listingId: LISTING_ID },
      {
        now: () => now,
        enqueuePush: async (p) => {
          pushJobs.push(p);
        },
        repo: {
          async getQuestionContext() {
            return {
              ...baseQuestionContext,
              question: 'What is the battery health percentage?',
            };
          },
          async saveAutoAnswer(input) {
            savedAnswers.push(input);
            return true;
          },
          async createNotification(input) {
            notifications.push(input);
            seq += 1;
            return { id: makeNotifUuid(seq) };
          },
        },
      },
    );

    expect(enRes.shouldAutoAnswer).toBe(true);
    expect(enRes.routeToHumanSeller).toBe(false);
    expect(enRes.isAutoAnswered).toBe(true);
    expect(enRes.questionStatus).toBe('ANSWERED');
    expect(enRes.reason).toBe('GROUNDED_FACTUAL_ANSWER');
    expect(enRes.answerText).toContain('94%');
    expect(enRes.attributedAnswer).toContain('AI answer from listing details');
    expect(enRes.notificationSent).toBe('QUESTION_ANSWERED');
    expect(enRes.notifiedUserId).toBe(BUYER_ID);
    expect(savedAnswers[0]?.isAutoAnswered).toBe(true);
    expect(savedAnswers[0]?.isAnsweredByAi).toBe(true);
    expect(savedAnswers[0]?.groundedFields).toContain('attributes.battery_health_pct');
    expect(notifications[0]?.type).toBe('QUESTION_ANSWERED');
    expect(notifications[0]?.userId).toBe(BUYER_ID);
    expect(pushJobs).toHaveLength(1);

    // 2. Malayalam factual question
    const mlRes = await processAutoAnswerQaJob(
      { questionId: QUESTION_ID_ML, listingId: LISTING_ID },
      {
        now: () => now,
        repo: {
          async getQuestionContext() {
            return {
              ...baseQuestionContext,
              questionId: QUESTION_ID_ML,
              askerLanguage: 'ml',
              question: 'ബിൽ ലഭ്യമാണോ?',
            };
          },
          async saveAutoAnswer(input) {
            savedAnswers.push(input);
            return true;
          },
          async createNotification(input) {
            notifications.push(input);
            seq += 1;
            return { id: makeNotifUuid(seq) };
          },
        },
      },
    );

    expect(mlRes.isAutoAnswered).toBe(true);
    expect(mlRes.answerText).toContain('ബിൽ ലഭ്യമാണ്');
    expect(mlRes.attributedAnswer).toContain('ലിസ്റ്റിംഗ് വിവരങ്ങളിൽ നിന്നുള്ള AI മറുപടി');
  });

  it('routes price negotiation questions to human seller, leaves question OPEN, and sends QUESTION_RECEIVED', async () => {
    const saveAutoAnswer = vi.fn().mockResolvedValue(true);
    const notifications: CreateQaNotificationInput[] = [];
    const pushJobs: NotificationPushJobPayload[] = [];

    const res = await processAutoAnswerQaJob(
      { questionId: QUESTION_ID_PRICE, listingId: LISTING_ID },
      {
        now: () => now,
        enqueuePush: async (p) => {
          pushJobs.push(p);
        },
        repo: {
          async getQuestionContext() {
            return {
              ...baseQuestionContext,
              questionId: QUESTION_ID_PRICE,
              question: 'What is your final price? Can you reduce the rate to 55k?',
            };
          },
          saveAutoAnswer,
          async createNotification(input) {
            notifications.push(input);
            return { id: makeNotifUuid(201) };
          },
        },
      },
    );

    expect(res.shouldAutoAnswer).toBe(false);
    expect(res.routeToHumanSeller).toBe(true);
    expect(res.isAutoAnswered).toBe(false);
    expect(res.questionStatus).toBe('OPEN');
    expect(res.reason).toBe('PRICE_NEGOTIATION');
    expect(res.answerText).toBeNull();
    expect(res.notificationSent).toBe('QUESTION_RECEIVED');
    expect(res.notifiedUserId).toBe(SELLER_ID);
    expect(saveAutoAnswer).not.toHaveBeenCalled();
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.type).toBe('QUESTION_RECEIVED');
    expect(notifications[0]?.userId).toBe(SELLER_ID);
    expect(pushJobs).toHaveLength(1);
    expect(pushJobs[0]?.userId).toBe(SELLER_ID);
  });
});

describe('P3-WRK-01: kycRetention & p3Schedulers', () => {
  const now = new Date('2026-12-22T22:00:00.000Z'); // 03:30 IST next day

  it('purges > 30d abandoned KYC session metadata, deletes erased-account KYC rows, clears Redis keys, and verifies zero raw Aadhaar/PAN', async () => {
    const redis = createInMemoryWorkerRedis();
    await redis.set(`kyc:session:${KYC_EXPIRED_ID}`, 'transient-oauth-state');
    await redis.set(`kyc:ref:digilocker_txn_expired_01`, 'pending');
    await redis.set(`kyc:session:${KYC_DELETED_USER_ID}`, 'deleted-user-session');

    const expiredRow: KycVerificationRow = {
      id: KYC_EXPIRED_ID,
      userId: BUYER_ID,
      userStatus: 'ACTIVE',
      type: 'GOVT_ID',
      status: 'PENDING',
      providerRef: 'digilocker_txn_expired_01',
      maskedTarget: null,
      metadata: {
        documentType: 'DIGILOCKER',
        providerSessionUrl: 'https://kyc.example.test/session/abc',
        oauthState: 'secret-state-token',
        codeVerifier: 'pkce-verifier',
      },
      createdAt: new Date(now.getTime() - 35 * 86_400_000),
      updatedAt: new Date(now.getTime() - 35 * 86_400_000),
    };

    const deletedUserRow: KycVerificationRow = {
      id: KYC_DELETED_USER_ID,
      userId: DELETED_USER_ID,
      userStatus: 'DELETED',
      userDeletedAt: new Date(now.getTime() - 2 * 86_400_000),
      type: 'GOVT_ID',
      status: 'VERIFIED',
      providerRef: 'digilocker_ref_deleted_99',
      maskedTarget: 'XXXX-XXXX-4210',
      metadata: { documentType: 'DIGILOCKER' },
      createdAt: new Date(now.getTime() - 60 * 86_400_000),
      updatedAt: new Date(now.getTime() - 2 * 86_400_000),
    };

    const cleanVerifiedRow: KycVerificationRow = {
      id: KYC_CLEAN_VERIFIED_ID,
      userId: SELLER_ID,
      userStatus: 'ACTIVE',
      type: 'GOVT_ID',
      status: 'VERIFIED',
      providerRef: 'digilocker_verified_token_7788',
      maskedTarget: 'XXXX-XXXX-9182',
      metadata: { documentType: 'DIGILOCKER' },
      verifiedAt: new Date(now.getTime() - 5 * 86_400_000),
      createdAt: new Date(now.getTime() - 5 * 86_400_000),
      updatedAt: new Date(now.getTime() - 5 * 86_400_000),
    };

    const anomalousLeakedRow: KycVerificationRow = {
      id: KYC_LEAKED_RAW_ID,
      userId: BUYER_ID,
      userStatus: 'ACTIVE',
      type: 'GOVT_ID',
      status: 'VERIFIED',
      providerRef: 'digilocker_ref_ok_123',
      maskedTarget: '4321 8765 9012', // accidental unmasked 12-digit Aadhaar!
      metadata: {
        documentType: 'DIGILOCKER',
        panNumber: 'ABCDE1234F', // accidental forbidden key + raw PAN!
      },
      createdAt: new Date(now.getTime() - 3 * 86_400_000),
      updatedAt: new Date(now.getTime() - 3 * 86_400_000),
    };

    expect(inspectKycRecordForRawGovtId(cleanVerifiedRow)).toEqual({
      compliant: true,
      violations: [],
    });
    const leakCheck = inspectKycRecordForRawGovtId(anomalousLeakedRow);
    expect(leakCheck.compliant).toBe(false);
    expect(leakCheck.violations).toContain('RAW_AADHAAR_IN_MASKED_TARGET');
    expect(leakCheck.violations).toContain('FORBIDDEN_RAW_ID_METADATA_KEY');
    expect(leakCheck.violations).toContain('RAW_PAN_IN_METADATA');

    const purgedSessions: Array<{ verificationId: string; sanitizedMetadata: Record<string, unknown> }> = [];
    const deletedIds: string[] = [];
    const scrubbedViolations: Array<{
      verificationId: string;
      scrubMaskedTarget: boolean;
      sanitizedMetadata: Record<string, unknown>;
    }> = [];

    const res = await processKycRetentionJob(
      { scheduledAtIso: now.toISOString(), retentionDays: 30 },
      {
        now: () => now,
        redis,
        repo: {
          async findExpiredTransientKycSessions({ cutoff }) {
            expect(cutoff.toISOString()).toBe('2026-11-22T22:00:00.000Z');
            return [expiredRow];
          },
          async purgeExpiredKycSession({ verificationId, sanitizedMetadata }) {
            purgedSessions.push({ verificationId, sanitizedMetadata });
            return true;
          },
          async findDeletedAccountKycVerifications() {
            return [deletedUserRow];
          },
          async deleteKycVerificationsByIds(ids) {
            deletedIds.push(...ids);
            return ids.length;
          },
          async listRetainedKycVerificationsForAudit() {
            return [cleanVerifiedRow, anomalousLeakedRow];
          },
          async scrubNonCompliantKycRecord(params) {
            scrubbedViolations.push({
              verificationId: params.verificationId,
              scrubMaskedTarget: params.scrubMaskedTarget,
              sanitizedMetadata: params.sanitizedMetadata,
            });
            return true;
          },
        },
      },
    );

    expect(res).toEqual({
      cutoffIso: '2026-11-22T22:00:00.000Z',
      retentionDays: 30,
      dryRun: false,
      expiredSessionsFound: 1,
      expiredSessionsPurged: 1,
      deletedAccountRecordsFound: 1,
      deletedAccountRecordsPurged: 1,
      redisKeysDeleted: 3,
      complianceScannedCount: 2,
      complianceViolationsCount: 1,
      complianceScrubbedCount: 1,
      zeroRawGovtIdVerified: true,
    });

    // Transient OAuth/session URLs stripped, safe documentType preserved
    expect(purgedSessions[0]).toEqual({
      verificationId: KYC_EXPIRED_ID,
      sanitizedMetadata: { documentType: 'DIGILOCKER' },
    });
    expect(deletedIds).toEqual([KYC_DELETED_USER_ID]);
    expect(await redis.get(`kyc:session:${KYC_EXPIRED_ID}`)).toBeNull();
    expect(await redis.get(`kyc:session:${KYC_DELETED_USER_ID}`)).toBeNull();

    // Anomalous raw Aadhaar/PAN scrubbed immediately
    expect(scrubbedViolations).toEqual([
      {
        verificationId: KYC_LEAKED_RAW_ID,
        scrubMaskedTarget: true,
        sanitizedMetadata: { documentType: 'DIGILOCKER' },
      },
    ]);
  });

  it('registers singleton BullMQ schedulers for visit.reminder (*/10 * * * *) and kyc.retention (0 22 * * * / 03:30 IST)', async () => {
    const visitUpsert = vi.fn().mockResolvedValue(undefined);
    const kycUpsert = vi.fn().mockResolvedValue(undefined);

    expect(PHASE3_SCHEDULER_SPECS).toHaveLength(2);
    expect(VISIT_REMINDER_CRON_PATTERN).toBe('*/10 * * * *');
    expect(KYC_RETENTION_CRON_PATTERN).toBe('0 22 * * *');

    const regs = await registerAllPhase3Schedulers(
      {
        [VISIT_REMINDER_QUEUE_NAME]: { upsertJobScheduler: visitUpsert },
        [KYC_RETENTION_QUEUE_NAME]: { upsertJobScheduler: kycUpsert },
      },
      { now: () => now },
    );

    expect(regs).toEqual([
      {
        queueName: 'visit.reminder',
        schedulerId: VISIT_REMINDER_SCHEDULER_ID,
        pattern: '*/10 * * * *',
        tz: 'UTC',
      },
      {
        queueName: 'kyc.retention',
        schedulerId: KYC_RETENTION_SCHEDULER_ID,
        pattern: '0 22 * * *',
        tz: 'UTC',
      },
    ]);
    expect(visitUpsert).toHaveBeenCalledTimes(1);
    expect(kycUpsert).toHaveBeenCalledTimes(1);
  });
});
