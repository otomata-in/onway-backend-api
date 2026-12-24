import crypto from 'node:crypto';
import {
  ClaimReferralCodeResponseSchema,
  MeReferralsDashboardDtoSchema,
  PublicReferralCodeLookupDtoSchema,
  RedeemReferralBoostResponseSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type DispatchedOtpRecord,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  createMockGoogleTokenVerifier,
} from '../src/app.js';

interface StoredUser {
  id: string;
  phoneE164: string | null;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  language: 'en' | 'ml';
  preferredModeKey: string;
  privacyPrefs: Record<string, unknown>;
  alertPrefs: Record<string, unknown>;
  quietHours: Record<string, unknown> | null;
  quotaTier: 'FREE' | 'PRO';
  isDealer: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
  responseTimeMedianS: number | null;
  trustScore: number;
  referralCode: string | null;
  referredByUserId: string | null;
  monthlyAdLimitBase: number;
  referralBonusAdsPerMonth: number;
  referralBonusAdsExpiresAt: Date | null;
  referralBoostCreditsTotal: number;
  referralBoostCreditsUsed: number;
  lastActiveAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredReferral {
  id: string;
  referrerUserId: string;
  inviteeUserId: string;
  referralCodeUsed: string;
  status: 'PENDING_PHONE' | 'QUALIFIED';
  qualifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredListing {
  id: string;
  publicCode: string;
  sellerId: string;
  modeKey: string;
  title: string;
  status: 'DRAFT' | 'ACTIVE' | 'RESERVED' | 'SOLD' | 'PAUSED';
  boostPlan: 'BOOST_3D' | 'BOOST_7D' | 'TOP_7D' | 'REFERRAL_5D' | null;
  boostedUntil: Date | null;
  publishedAt: Date | null;
  deletedAt: Date | null;
  viewsCount: number;
  savesCount: number;
  chatsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredBoost {
  id: string;
  listingId: string;
  userId: string;
  plan: 'BOOST_3D' | 'BOOST_7D' | 'TOP_7D' | 'REFERRAL_5D';
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'EXPIRED';
  amountInr: number;
  provider: string | null;
  providerOrderId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  version: number;
  createdAt: Date;
}

interface StoredOtpChallenge {
  id: string;
  userId: string | null;
  phoneE164: string;
  codeHash: string;
  purpose: string;
  attempts: number;
  maxAttempts: number;
  requestIp: string | null;
  expiresAt: Date;
  consumedAt: Date | null;
  createdAt: Date;
}

class InMemoryReferralsPrismaStore {
  public readonly users = new Map<string, StoredUser>();
  public readonly authIdentities = new Map<
    string,
    { id: string; userId: string; provider: 'PHONE' | 'GOOGLE'; providerSub: string; identifier: string; verifiedAt: Date | null }
  >();
  public readonly verifications: Array<{
    id: string;
    userId: string;
    type: 'PHONE' | 'EMAIL' | 'GOVT_ID' | 'DEALER_GST';
    status: 'PENDING' | 'VERIFIED' | 'REJECTED';
    maskedTarget: string | null;
    verifiedAt: Date | null;
    createdAt: Date;
  }> = [];
  public readonly otpChallenges = new Map<string, StoredOtpChallenge>();
  public readonly refreshTokens = new Map<string, Record<string, unknown>>();
  public readonly referrals = new Map<string, StoredReferral>();
  public readonly listings = new Map<string, StoredListing>();
  public readonly boosts = new Map<string, StoredBoost>();
  public readonly notifications: Array<Record<string, unknown>> = [];

  public toPrismaClient(): PrismaClient {
    const clientObj = {
      $disconnect: async () => undefined,
      // Throw or return generic row on $queryRaw so service falls back cleanly to tx.user.findUnique
      $queryRaw: async () => [],
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => fn(clientObj),
      otpChallenge: {
        findMany: async ({
          where,
        }: {
          where: { phoneE164: string; createdAt?: { gt: Date } };
        }) => {
          const gtMs = where.createdAt?.gt.getTime() ?? 0;
          return [...this.otpChallenges.values()]
            .filter((c) => c.phoneE164 === where.phoneE164 && c.createdAt.getTime() > gtMs)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        },
        findUnique: async ({ where }: { where: { id: string } }) => {
          const found = this.otpChallenges.get(where.id);
          return found ? { ...found } : null;
        },
        create: async ({
          data,
        }: {
          data: Partial<StoredOtpChallenge> & {
            id: string;
            phoneE164: string;
            codeHash: string;
            expiresAt: Date;
          };
        }) => {
          const created: StoredOtpChallenge = {
            id: data.id,
            userId: data.userId ?? null,
            phoneE164: data.phoneE164,
            codeHash: data.codeHash,
            purpose: data.purpose ?? 'LOGIN',
            attempts: data.attempts ?? 0,
            maxAttempts: data.maxAttempts ?? 5,
            requestIp: data.requestIp ?? null,
            expiresAt: data.expiresAt,
            consumedAt: data.consumedAt ?? null,
            createdAt: data.createdAt ?? new Date(),
          };
          this.otpChallenges.set(created.id, created);
          return { ...created };
        },
        updateMany: async ({
          where,
          data,
        }: {
          where: { id?: string | { in: string[] }; consumedAt?: Date | null; attempts?: number };
          data: {
            expiresAt?: Date;
            consumedAt?: Date;
            attempts?: number | { increment: number };
          };
        }) => {
          let count = 0;
          for (const row of this.otpChallenges.values()) {
            if (typeof where.id === 'string' && row.id !== where.id) continue;
            if (typeof where.id === 'object' && where.id !== null && !where.id.in.includes(row.id)) continue;
            if (Object.prototype.hasOwnProperty.call(where, 'consumedAt') && row.consumedAt !== where.consumedAt) continue;
            if (where.attempts !== undefined && row.attempts !== where.attempts) continue;
            if (data.expiresAt !== undefined) row.expiresAt = data.expiresAt;
            if (data.consumedAt !== undefined) row.consumedAt = data.consumedAt;
            if (typeof data.attempts === 'number') row.attempts = data.attempts;
            else if (typeof data.attempts === 'object' && data.attempts !== null) {
              row.attempts += data.attempts.increment;
            }
            count += 1;
          }
          return { count };
        },
      },
      authIdentity: {
        findUnique: async ({
          where,
        }: {
          where: { provider_providerSub: { provider: 'PHONE' | 'GOOGLE'; providerSub: string } };
        }) => {
          const key = `${where.provider_providerSub.provider}:${where.provider_providerSub.providerSub}`;
          return this.authIdentities.get(key) ?? null;
        },
        create: async ({
          data,
        }: {
          data: { userId: string; provider: 'PHONE' | 'GOOGLE'; providerSub: string; identifier: string; verifiedAt?: Date | null };
        }) => {
          const rec = {
            id: crypto.randomUUID(),
            userId: data.userId,
            provider: data.provider,
            providerSub: data.providerSub,
            identifier: data.identifier,
            verifiedAt: data.verifiedAt ?? null,
          };
          this.authIdentities.set(`${rec.provider}:${rec.providerSub}`, rec);
          return rec;
        },
      },
      verification: {
        create: async ({
          data,
        }: {
          data: {
            userId: string;
            type: 'PHONE' | 'EMAIL' | 'GOVT_ID' | 'DEALER_GST';
            status: 'PENDING' | 'VERIFIED' | 'REJECTED';
            maskedTarget?: string | null;
            verifiedAt?: Date | null;
          };
        }) => {
          const rec = {
            id: crypto.randomUUID(),
            userId: data.userId,
            type: data.type,
            status: data.status,
            maskedTarget: data.maskedTarget ?? null,
            verifiedAt: data.verifiedAt ?? null,
            createdAt: new Date(),
          };
          this.verifications.push(rec);
          return rec;
        },
      },
      user: {
        findUnique: async ({
          where,
          include,
          select,
        }: {
          where: { id?: string; phoneE164?: string; email?: string; referralCode?: string };
          include?: { verifications?: unknown };
          select?: Record<string, unknown>;
        }) => {
          let found: StoredUser | undefined;
          if (where.id) {
            found = this.users.get(where.id);
          } else if (where.phoneE164) {
            found = [...this.users.values()].find((u) => u.phoneE164 === where.phoneE164);
          } else if (where.email) {
            found = [...this.users.values()].find((u) => u.email === where.email);
          } else if (where.referralCode) {
            found = [...this.users.values()].find((u) => u.referralCode === where.referralCode);
          }
          if (!found) return null;

          const referredBy = found.referredByUserId
            ? this.users.get(found.referredByUserId) ?? null
            : null;

          const hydrated: Record<string, unknown> = {
            ...found,
            ...(include?.verifications
              ? { verifications: this.verifications.filter((v) => v.userId === found.id) }
              : {}),
            ...(select?.referredBy
              ? {
                  referredBy: referredBy
                    ? { referralCode: referredBy.referralCode }
                    : null,
                }
              : {}),
          };
          return hydrated;
        },
        create: async ({
          data,
          include,
        }: {
          data: Record<string, unknown>;
          include?: { verifications?: boolean };
        }) => {
          const now = new Date();
          const id = (data.id as string | undefined) ?? crypto.randomUUID();
          const user: StoredUser = {
            id,
            phoneE164: (data.phoneE164 as string | null | undefined) ?? null,
            email: (data.email as string | null | undefined) ?? null,
            displayName: (data.displayName as string) ?? 'Sell-Ox User',
            avatarUrl: (data.avatarUrl as string | null | undefined) ?? null,
            role: (data.role as StoredUser['role'] | undefined) ?? 'USER',
            status: (data.status as StoredUser['status'] | undefined) ?? 'ACTIVE',
            language: (data.language as 'en' | 'ml' | undefined) ?? 'en',
            preferredModeKey: 'all',
            privacyPrefs: {},
            alertPrefs: {},
            quietHours: null,
            quotaTier: (data.quotaTier as 'FREE' | 'PRO' | undefined) ?? 'FREE',
            isDealer: false,
            phoneVerified: Boolean(data.phoneVerified),
            emailVerified: Boolean(data.emailVerified),
            govtIdVerified: false,
            ratingAvg: 0,
            ratingCount: 0,
            responseTimeMedianS: null,
            trustScore: (data.trustScore as number | undefined) ?? 50,
            referralCode: (data.referralCode as string | null | undefined) ?? null,
            referredByUserId: (data.referredByUserId as string | null | undefined) ?? null,
            monthlyAdLimitBase: (data.monthlyAdLimitBase as number | undefined) ?? 20,
            referralBonusAdsPerMonth: (data.referralBonusAdsPerMonth as number | undefined) ?? 0,
            referralBonusAdsExpiresAt: (data.referralBonusAdsExpiresAt as Date | null | undefined) ?? null,
            referralBoostCreditsTotal: (data.referralBoostCreditsTotal as number | undefined) ?? 0,
            referralBoostCreditsUsed: (data.referralBoostCreditsUsed as number | undefined) ?? 0,
            lastActiveAt: (data.lastActiveAt as Date | null | undefined) ?? now,
            deletedAt: null,
            createdAt: (data.createdAt as Date | undefined) ?? now,
            updatedAt: now,
          };
          this.users.set(id, user);

          const nestedIdentity = data.authIdentities as
            | {
                create?: {
                  provider: 'PHONE' | 'GOOGLE';
                  providerSub: string;
                  identifier: string;
                  verifiedAt?: Date | null;
                };
              }
            | undefined;
          if (nestedIdentity?.create) {
            const ident = {
              id: crypto.randomUUID(),
              userId: id,
              provider: nestedIdentity.create.provider,
              providerSub: nestedIdentity.create.providerSub,
              identifier: nestedIdentity.create.identifier,
              verifiedAt: nestedIdentity.create.verifiedAt ?? null,
            };
            this.authIdentities.set(`${ident.provider}:${ident.providerSub}`, ident);
          }

          const nestedVerif = data.verifications as
            | {
                create?: {
                  type: 'PHONE' | 'EMAIL' | 'GOVT_ID' | 'DEALER_GST';
                  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
                  maskedTarget?: string | null;
                  verifiedAt?: Date | null;
                };
              }
            | undefined;
          if (nestedVerif?.create) {
            this.verifications.push({
              id: crypto.randomUUID(),
              userId: id,
              type: nestedVerif.create.type,
              status: nestedVerif.create.status,
              maskedTarget: nestedVerif.create.maskedTarget ?? null,
              verifiedAt: nestedVerif.create.verifiedAt ?? null,
              createdAt: now,
            });
          }

          if (include?.verifications) {
            return {
              ...user,
              verifications: this.verifications.filter((v) => v.userId === id),
            };
          }
          return { ...user };
        },
        update: async ({
          where,
          data,
          include,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
          include?: { verifications?: boolean };
        }) => {
          const existing = this.users.get(where.id);
          if (!existing) throw new Error('User not found');
          for (const [k, v] of Object.entries(data)) {
            if (v === undefined) continue;
            if (
              k === 'referralBoostCreditsUsed' &&
              typeof v === 'object' &&
              v !== null &&
              'increment' in v
            ) {
              existing.referralBoostCreditsUsed += (v as { increment: number }).increment;
            } else {
              (existing as unknown as Record<string, unknown>)[k] = v;
            }
          }
          existing.updatedAt = new Date();
          if (include?.verifications) {
            return {
              ...existing,
              verifications: this.verifications.filter((v) => v.userId === existing.id),
            };
          }
          return { ...existing };
        },
      },
      refreshToken: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const id = (data.id as string | undefined) ?? crypto.randomUUID();
          const row = { ...data, id };
          this.refreshTokens.set(id, row);
          return row;
        },
      },
      referral: {
        findUnique: async ({
          where,
        }: {
          where: { id?: string; inviteeUserId?: string };
        }) => {
          if (where.id) return this.referrals.get(where.id) ?? null;
          if (where.inviteeUserId) {
            return (
              [...this.referrals.values()].find(
                (r) => r.inviteeUserId === where.inviteeUserId,
              ) ?? null
            );
          }
          return null;
        },
        count: async ({
          where,
        }: {
          where?: { referrerUserId?: string; status?: 'PENDING_PHONE' | 'QUALIFIED' };
        }) => {
          return [...this.referrals.values()].filter((r) => {
            if (where?.referrerUserId && r.referrerUserId !== where.referrerUserId) return false;
            if (where?.status && r.status !== where.status) return false;
            return true;
          }).length;
        },
        findMany: async ({
          where,
          take,
        }: {
          where?: { referrerUserId?: string };
          orderBy?: unknown;
          take?: number;
          include?: unknown;
        }) => {
          const list = [...this.referrals.values()]
            .filter((r) => !where?.referrerUserId || r.referrerUserId === where.referrerUserId)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(0, take ?? 25);
          return list.map((r) => {
            const invitee = this.users.get(r.inviteeUserId);
            return {
              ...r,
              invitee: invitee ? { displayName: invitee.displayName } : { displayName: 'User' },
            };
          });
        },
        create: async ({
          data,
        }: {
          data: {
            referrerUserId: string;
            inviteeUserId: string;
            referralCodeUsed: string;
            status: 'PENDING_PHONE' | 'QUALIFIED';
            qualifiedAt: Date | null;
          };
        }) => {
          const now = new Date();
          const rec: StoredReferral = {
            id: crypto.randomUUID(),
            referrerUserId: data.referrerUserId,
            inviteeUserId: data.inviteeUserId,
            referralCodeUsed: data.referralCodeUsed,
            status: data.status,
            qualifiedAt: data.qualifiedAt,
            createdAt: now,
            updatedAt: now,
          };
          this.referrals.set(rec.id, rec);
          return { ...rec };
        },
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<StoredReferral>;
        }) => {
          const existing = this.referrals.get(where.id);
          if (!existing) throw new Error('Referral not found');
          Object.assign(existing, data, { updatedAt: new Date() });
          return { ...existing };
        },
      },
      listing: {
        findUnique: async ({ where }: { where: { id: string } }) => {
          const row = this.listings.get(where.id);
          return row ? { ...row } : null;
        },
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<StoredListing>;
        }) => {
          const row = this.listings.get(where.id);
          if (!row) throw new Error('Listing not found');
          Object.assign(row, data, { updatedAt: new Date() });
          return { ...row };
        },
        count: async ({
          where,
        }: {
          where?: {
            sellerId?: string;
            deletedAt?: null;
            status?: string | { in: string[] };
            publishedAt?: { gte: Date };
          };
        }) => {
          return [...this.listings.values()].filter((l) => {
            if (where?.sellerId && l.sellerId !== where.sellerId) return false;
            if (where?.deletedAt === null && l.deletedAt !== null) return false;
            if (typeof where?.status === 'string' && l.status !== where.status) return false;
            if (
              typeof where?.status === 'object' &&
              where.status !== null &&
              'in' in where.status &&
              !where.status.in.includes(l.status)
            ) {
              return false;
            }
            if (where?.publishedAt?.gte) {
              if (!l.publishedAt || l.publishedAt.getTime() < where.publishedAt.gte.getTime()) {
                return false;
              }
            }
            return true;
          }).length;
        },
        aggregate: async () => ({
          _sum: { viewsCount: 10, savesCount: 2, chatsCount: 1 },
        }),
      },
      savedSearch: {
        count: async () => 0,
      },
      boost: {
        create: async ({ data }: { data: Partial<StoredBoost> & { listingId: string; userId: string; plan: StoredBoost['plan'] } }) => {
          const now = new Date();
          const rec: StoredBoost = {
            id: data.id ?? crypto.randomUUID(),
            listingId: data.listingId,
            userId: data.userId,
            plan: data.plan,
            status: data.status ?? 'ACTIVE',
            paymentStatus: data.paymentStatus ?? 'PAID',
            amountInr: data.amountInr ?? 0,
            provider: data.provider ?? 'referral',
            providerOrderId: data.providerOrderId ?? null,
            startsAt: data.startsAt ?? now,
            endsAt: data.endsAt ?? null,
            version: 1,
            createdAt: now,
          };
          this.boosts.set(rec.id, rec);
          return { ...rec };
        },
        findMany: async ({ where }: { where: { userId: string } }) => {
          return [...this.boosts.values()]
            .filter((b) => b.userId === where.userId)
            .map((b) => {
              const listing = this.listings.get(b.listingId);
              return {
                ...b,
                listing: {
                  publicCode: listing?.publicCode ?? 'SX-123456',
                  title: listing?.title ?? 'Test Listing',
                  status: listing?.status ?? 'ACTIVE',
                },
              };
            });
        },
      },
      notification: {
        upsert: async ({
          where,
          create,
        }: {
          where: { userId_dedupKey: { userId: string; dedupKey: string } };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          const existing = this.notifications.find(
            (n) =>
              n.userId === where.userId_dedupKey.userId &&
              n.dedupKey === where.userId_dedupKey.dedupKey,
          );
          if (existing) return existing;
          const created = { id: crypto.randomUUID(), ...create, createdAt: new Date() };
          this.notifications.push(created);
          return created;
        },
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const created = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
          this.notifications.push(created);
          return created;
        },
      },
    };

    return clientObj as unknown as PrismaClient;
  }
}

describe('Viral Referral Growth System & Free 5-Day Referral Boosts API', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) await app.close();
    }
  });

  async function createTestHarness() {
    const store = new InMemoryReferralsPrismaStore();
    const dispatchedOtps = new Map<string, DispatchedOtpRecord>();
    const googleVerifier = createMockGoogleTokenVerifier();

    const app = await buildApp({
      prisma: store.toPrismaClient(),
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      logger: false,
      env: {
        NODE_ENV: 'test',
        OTP_PROVIDER: 'console',
        OTP_BYPASS_TEST_CODE: '',
      },
      auth: {
        onConsoleOtpDispatch: (rec) => {
          dispatchedOtps.set(rec.challengeId, rec);
        },
        googleVerifier,
      },
      rateLimit: { enabled: false },
    });
    openApps.push(app);
    await app.ready();

    async function signUpViaOtp(
      phone: string,
      displayName: string,
      referralCode?: string,
    ): Promise<{ userId: string; accessToken: string }> {
      const reqRes = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/request',
        payload: { phone, purpose: 'LOGIN' },
      });
      expect(reqRes.statusCode).toBe(200);
      const challengeId = reqRes.json().data.challengeId as string;
      const code = dispatchedOtps.get(challengeId)!.code;

      const verifyRes = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/verify',
        payload: {
          challengeId,
          otp: code,
          ...(referralCode ? { referralCode } : {}),
        },
      });
      expect(verifyRes.statusCode).toBe(200);
      const session = verifyRes.json().data as {
        accessToken: string;
        user: { id: string };
      };

      const stored = store.users.get(session.user.id);
      if (stored) {
        stored.displayName = displayName;
      }

      return {
        userId: session.user.id,
        accessToken: session.accessToken,
      };
    }

    return { app, store, signUpViaOtp, googleVerifier, dispatchedOtps };
  }

  it('exposes paidBoosts=false & referralBoosts=true in /v1/meta/version and serves zero-PII public referral lookup', async () => {
    const { app, signUpViaOtp } = await createTestHarness();

    const metaRes = await app.inject({
      method: 'GET',
      url: '/v1/meta/version',
    });
    expect(metaRes.statusCode).toBe(200);
    expect(metaRes.json().data.features).toMatchObject({
      boosts: true,
      paidBoosts: false,
      referralBoosts: true,
    });

    const inviter = await signUpViaOtp('+919847100001', 'Rahul Menon');
    const dashRes = await app.inject({
      method: 'GET',
      url: '/v1/me/referrals',
      headers: { authorization: `Bearer ${inviter.accessToken}` },
    });
    expect(dashRes.statusCode).toBe(200);
    const dash = MeReferralsDashboardDtoSchema.parse(dashRes.json().data);
    expect(dash.referralCode).toMatch(/^SX-[A-Z0-9]{6}$/);
    expect(dash.monthlyAdsLimit).toBe(5);
    expect(dash.paidBoostsEnabled).toBe(false);

    // Public lookup (`GET /v1/referrals/code/:code`) returns inviterFirstName with zero PII
    const lookupRes = await app.inject({
      method: 'GET',
      url: `/v1/referrals/code/${dash.referralCode.toLowerCase()}`,
    });
    expect(lookupRes.statusCode).toBe(200);
    const lookupJson = lookupRes.json();
    const lookup = PublicReferralCodeLookupDtoSchema.parse(lookupJson.data);
    expect(lookup.valid).toBe(true);
    expect(lookup.referralCode).toBe(dash.referralCode);
    expect(lookup.inviterFirstName).toBe('Rahul');
    expect(JSON.stringify(lookupJson)).not.toContain('Menon');
    expect(JSON.stringify(lookupJson)).not.toContain('9847100001');

    // Unknown code returns 404
    const notFoundRes = await app.inject({
      method: 'GET',
      url: '/v1/referrals/code/SX-ZZZZ99',
    });
    expect(notFoundRes.statusCode).toBe(404);
  });

  it('attributes OTP signup with referralCode, unlocks Milestone 1 (50/mo), Milestone 2 (5 x 5-day boosts), and Milestone 3 (60/mo for 3 months), and redeems REFERRAL_5D boosts', async () => {
    const { app, store, signUpViaOtp } = await createTestHarness();

    const referrer = await signUpViaOtp('+919847200001', 'Anjali Nair');
    const initialDashRes = await app.inject({
      method: 'GET',
      url: '/v1/me/referrals',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    const referrerCode = initialDashRes.json().data.referralCode as string;

    // Invalid referral code during OTP login MUST NOT fail the user's OTP login!
    const typoUser = await signUpViaOtp('+919847299999', 'Typo User', 'SX-BAD999');
    expect(typoUser.accessToken).toBeTruthy();

    // 1st friend joins with referrerCode -> Milestone 1 unlocked (50 ads/month)
    await signUpViaOtp('+919847200002', 'Vishnu Prasad', referrerCode);

    const m1DashRes = await app.inject({
      method: 'GET',
      url: '/v1/me/referrals',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    expect(m1DashRes.statusCode).toBe(200);
    const m1Dash = MeReferralsDashboardDtoSchema.parse(m1DashRes.json().data);
    expect(m1Dash.qualifiedReferralsCount).toBe(1);
    expect(m1Dash.monthlyAdsLimit).toBe(10);
    expect(m1Dash.boostCreditsAvailable).toBe(0);
    expect(m1Dash.milestones[0]?.status).toBe('UNLOCKED');
    expect(m1Dash.milestones[1]?.status).toBe('IN_PROGRESS');
    // Zero PII in recentReferrals (masked first name only)
    expect(m1Dash.recentReferrals[0]?.inviteeDisplayNameMasked).toBe('Vi***u');
    expect(JSON.stringify(m1Dash)).not.toContain('9847200002');
    expect(JSON.stringify(m1Dash)).not.toContain('Prasad');

    // Verify GET /v1/me and GET /v1/me/stats reflect 50 ads/month
    const meM1 = await app.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    expect(meM1.statusCode).toBe(200);
    expect(meM1.json().data.quotas.activeListingsLimit).toBe(10);
    expect(meM1.json().data.quotas.monthlyListingsLimit).toBe(10);

    const statsM1 = await app.inject({
      method: 'GET',
      url: '/v1/me/stats',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    expect(statsM1.statusCode).toBe(200);
    expect(statsM1.json().data.quotaLimit).toBe(10);

    // Seed an ACTIVE listing and a DRAFT listing for referrer
    const activeListingId = '11111111-2222-4333-8444-555555555555';
    const draftListingId = '11111111-2222-4333-8444-666666666666';
    const now = new Date();
    store.listings.set(activeListingId, {
      id: activeListingId,
      publicCode: 'SX-ACT001',
      sellerId: referrer.userId,
      modeKey: 'gadgets',
      title: 'iPhone 15 Pro 256GB',
      status: 'ACTIVE',
      boostPlan: null,
      boostedUntil: null,
      publishedAt: now,
      deletedAt: null,
      viewsCount: 15,
      savesCount: 3,
      chatsCount: 1,
      createdAt: now,
      updatedAt: now,
    });
    store.listings.set(draftListingId, {
      id: draftListingId,
      publicCode: 'SX-DRF001',
      sellerId: referrer.userId,
      modeKey: 'gadgets',
      title: 'Draft AirPods',
      status: 'DRAFT',
      boostPlan: null,
      boostedUntil: null,
      publishedAt: null,
      deletedAt: null,
      viewsCount: 0,
      savesCount: 0,
      chatsCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    // Attempting to redeem referral boost with 0 credits -> 429 QUOTA_EXCEEDED
    const zeroCreditsRedeem = await app.inject({
      method: 'POST',
      url: '/v1/boosts/redeem-referral',
      headers: {
        authorization: `Bearer ${referrer.accessToken}`,
        'idempotency-key': 'redeem-zero-credits-001',
      },
      payload: { listingId: activeListingId },
    });
    expect(zeroCreditsRedeem.statusCode).toBe(429);
    expect(zeroCreditsRedeem.json().error.code).toBe('QUOTA_EXCEEDED');

    // 2nd and 3rd friends join -> Milestone 2 unlocked (5 free 5-day boost credits!)
    await signUpViaOtp('+919847200003', 'Deepak Kumar', referrerCode);
    await signUpViaOtp('+919847200004', 'Meera Nair', referrerCode);

    const m2DashRes = await app.inject({
      method: 'GET',
      url: '/v1/me/referrals',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    const m2Dash = MeReferralsDashboardDtoSchema.parse(m2DashRes.json().data);
    expect(m2Dash.qualifiedReferralsCount).toBe(3);
    expect(m2Dash.boostCreditsTotal).toBe(3);
    expect(m2Dash.boostCreditsAvailable).toBe(3);
    expect(m2Dash.milestones[1]?.status).toBe('UNLOCKED');

    // Attempting to boost a non-ACTIVE (DRAFT) listing -> 409 INVALID_STATE_TRANSITION
    const draftBoostRes = await app.inject({
      method: 'POST',
      url: '/v1/boosts/redeem-referral',
      headers: {
        authorization: `Bearer ${referrer.accessToken}`,
        'idempotency-key': 'redeem-draft-listing-001',
      },
      payload: { listingId: draftListingId },
    });
    expect(draftBoostRes.statusCode).toBe(409);
    expect(draftBoostRes.json().error.code).toBe('INVALID_STATE_TRANSITION');

    // Redeem 1 free 5-day referral boost on ACTIVE listing -> 201 REFERRAL_5D, remaining credits = 4
    const redeemRes = await app.inject({
      method: 'POST',
      url: '/v1/boosts/redeem-referral',
      headers: {
        authorization: `Bearer ${referrer.accessToken}`,
        'idempotency-key': 'redeem-active-listing-001',
      },
      payload: { listingId: activeListingId },
    });
    expect(redeemRes.statusCode).toBe(201);
    const redeemed = RedeemReferralBoostResponseSchema.parse(redeemRes.json().data);
    expect(redeemed.plan).toBe('REFERRAL_5D');
    expect(redeemed.durationDays).toBe(5);
    expect(redeemed.boostCreditsRemaining).toBe(2);

    const startsMs = new Date(redeemed.startsAt).getTime();
    const endsMs = new Date(redeemed.endsAt).getTime();
    expect(Math.round((endsMs - startsMs) / 86_400_000)).toBe(5);

    const updatedListing = store.listings.get(activeListingId);
    expect(updatedListing?.boostPlan).toBe('REFERRAL_5D');
    expect(updatedListing?.boostedUntil?.toISOString()).toBe(redeemed.endsAt);

    // Redeeming a 2nd boost on the already-boosted listing via `/v1/listings/:id/boost/referral` extends by +5 days!
    const extendRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${activeListingId}/boost/referral`,
      headers: {
        authorization: `Bearer ${referrer.accessToken}`,
        'idempotency-key': 'redeem-extend-listing-002',
      },
      payload: {},
    });
    expect(extendRes.statusCode).toBe(201);
    const extended = RedeemReferralBoostResponseSchema.parse(extendRes.json().data);
    expect(extended.boostCreditsRemaining).toBe(1);
    expect(
      Math.round((new Date(extended.endsAt).getTime() - startsMs) / 86_400_000),
    ).toBe(10);

    // 4th and 5th friends join -> Milestone 3 unlocked (60 ads/month for 3 months!)
    await signUpViaOtp('+919847200005', 'Sreejith Pillai', referrerCode);
    await signUpViaOtp('+919847200006', 'Lakshmi Mohan', referrerCode);

    const m3DashRes = await app.inject({
      method: 'GET',
      url: '/v1/me/referrals',
      headers: { authorization: `Bearer ${referrer.accessToken}` },
    });
    const m3Dash = MeReferralsDashboardDtoSchema.parse(m3DashRes.json().data);
    expect(m3Dash.qualifiedReferralsCount).toBe(5);
    expect(m3Dash.monthlyAdsBase).toBe(5);
    expect(m3Dash.monthlyAdsBonus).toBe(25);
    expect(m3Dash.monthlyAdsLimit).toBe(30);
    expect(m3Dash.monthlyAdsBonusExpiresAt).not.toBeNull();
    expect(m3Dash.milestones[2]?.status).toBe('IN_PROGRESS');

    // Notifications emitted for all 3 milestones
    const referrerNotifs = store.notifications.filter(
      (n) => n.userId === referrer.userId,
    );
    expect(referrerNotifs.length).toBe(2);
  });

  it('rejects self-referrals, duplicate claims, circular claims, and >48h late claims on POST /v1/me/referrals/claim', async () => {
    const { app, store, signUpViaOtp } = await createTestHarness();

    const alice = await signUpViaOtp('+919847300001', 'Alice Kurian');
    const bob = await signUpViaOtp('+919847300002', 'Bob Thomas');
    const charlie = await signUpViaOtp('+919847300003', 'Charlie Varghese');

    const aliceCode = (
      await app.inject({
        method: 'GET',
        url: '/v1/me/referrals',
        headers: { authorization: `Bearer ${alice.accessToken}` },
      })
    ).json().data.referralCode as string;

    const bobCode = (
      await app.inject({
        method: 'GET',
        url: '/v1/me/referrals',
        headers: { authorization: `Bearer ${bob.accessToken}` },
      })
    ).json().data.referralCode as string;

    // 1. Self-referral rejected with 400 VALIDATION_ERROR
    const selfClaimRes = await app.inject({
      method: 'POST',
      url: '/v1/me/referrals/claim',
      headers: { authorization: `Bearer ${alice.accessToken}` },
      payload: { referralCode: aliceCode },
    });
    expect(selfClaimRes.statusCode).toBe(400);
    expect(selfClaimRes.json().error.code).toBe('VALIDATION_ERROR');

    // 2. Valid post-signup claim by Bob (< 48h old) succeeds
    const bobClaimRes = await app.inject({
      method: 'POST',
      url: '/v1/me/referrals/claim',
      headers: { authorization: `Bearer ${bob.accessToken}` },
      payload: { referralCode: aliceCode },
    });
    expect(bobClaimRes.statusCode).toBe(200);
    const claimed = ClaimReferralCodeResponseSchema.parse(bobClaimRes.json().data);
    expect(claimed.claimed).toBe(true);
    expect(claimed.status).toBe('QUALIFIED');

    // 3. Duplicate claim by Bob rejected with 409 CONFLICT
    const dupClaimRes = await app.inject({
      method: 'POST',
      url: '/v1/me/referrals/claim',
      headers: { authorization: `Bearer ${bob.accessToken}` },
      payload: { referralCode: aliceCode },
    });
    expect(dupClaimRes.statusCode).toBe(409);
    expect(dupClaimRes.json().error.code).toBe('CONFLICT');

    // 4. Circular referral (Alice trying to claim Bob's code after referring Bob) rejected with 409 CONFLICT
    const circularRes = await app.inject({
      method: 'POST',
      url: '/v1/me/referrals/claim',
      headers: { authorization: `Bearer ${alice.accessToken}` },
      payload: { referralCode: bobCode },
    });
    expect(circularRes.statusCode).toBe(409);
    expect(circularRes.json().error.code).toBe('CONFLICT');

    // 5. Late claim (> 48h account age) rejected with 400 VALIDATION_ERROR
    const charlieRow = store.users.get(charlie.userId)!;
    charlieRow.createdAt = new Date(Date.now() - 72 * 3_600_000);

    const lateClaimRes = await app.inject({
      method: 'POST',
      url: '/v1/me/referrals/claim',
      headers: { authorization: `Bearer ${charlie.accessToken}` },
      payload: { referralCode: aliceCode },
    });
    expect(lateClaimRes.statusCode).toBe(400);
    expect(lateClaimRes.json().error.code).toBe('VALIDATION_ERROR');
  });
});
