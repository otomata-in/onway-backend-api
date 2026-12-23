import crypto from 'node:crypto';
import { Writable } from 'node:stream';
import {
  DEFAULT_REDACT_CENSOR,
  EnvValidationError,
  FORBIDDEN_PROD_APP_REVIEW_OTPS,
  createLogger,
  parseEnv,
} from '@sellox/config';
import {
  AuthSessionResponseSchema,
  OtpRequestResponseSchema,
} from '@sellox/contracts';
import { ApiErrorEnvelopeSchema } from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type OtpProviderAdapter,
  type SendOtpInput,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  createMockGoogleTokenVerifier,
  hashOtpCode,
} from '../src/app.js';

const REVIEWER_PHONE = '+919999000111';
const REVIEWER_STATIC_OTP = '739184';
const NORMAL_USER_PHONE = '+919847012345';

function makeBaseProdApiEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: 'production',
    LOG_LEVEL: 'info',
    DATABASE_URL:
      'postgresql://sellox_prod:strongpass@ep-cool-pooler.ap-southeast-1.aws.neon.tech/sellox?pgbouncer=true&sslmode=require',
    DIRECT_URL:
      'postgresql://sellox_prod:strongpass@ep-cool.ap-southeast-1.aws.neon.tech/sellox?sslmode=require',
    REDIS_URL: 'rediss://default:upstashpass@apn1-sellox.upstash.io:6379',
    JWT_ACCESS_SECRET: 'prod_jwt_access_secret_with_at_least_32_bytes_entropy_01',
    JWT_REFRESH_PEPPER: 'prod_jwt_refresh_pepper_with_at_least_32_bytes_entropy_02',
    LOCATION_FUZZ_SECRET: 'prod_location_fuzz_secret_with_at_least_32_bytes_entropy_03',
    IDENTITY_BAN_PEPPER: 'prod_identity_ban_pepper_with_at_least_32_bytes_entropy_04',
    OTP_PROVIDER: 'msg91',
    OTP_PROVIDER_API_KEY: 'msg91_live_api_key_xyz',
    S3_ENDPOINT: 'https://accountid.r2.cloudflarestorage.com',
    S3_REGION: 'auto',
    S3_BUCKET: 'sellox-media-prod',
    S3_ACCESS_KEY_ID: 'r2_live_key_id',
    S3_SECRET_ACCESS_KEY: 'r2_live_secret_access_key',
    S3_FORCE_PATH_STYLE: 'false',
    CDN_BASE_URL: 'https://cdn.onwaymarket.in',
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'AIzaSyProdGeminiKeyExample123456789',
    FCM_MODE: 'fcm',
    MCP_PUBLIC_BASE_URL: 'https://mcp.onwaymarket.in',
    API_INTERNAL_BASE_URL: 'http://sellox-api:4100',
    MCP_INTERNAL_SERVICE_TOKEN: 'prod_mcp_internal_service_token_min_32_bytes_entropy_05',
  };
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

interface StoredUser {
  id: string;
  phoneE164: string | null;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  language: 'en' | 'ml';
  quotaTier: 'FREE' | 'PRO';
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  trustScore: number;
  lastActiveAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredIdentity {
  id: string;
  userId: string;
  provider: 'PHONE' | 'GOOGLE';
  providerSub: string;
  identifier: string;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredVerification {
  id: string;
  userId: string;
  type: 'PHONE' | 'EMAIL' | 'GOVT_ID' | 'DEALER_GST';
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  maskedTarget: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredRefreshToken {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  replacedById: string | null;
  deviceId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
}

class InMemoryAuthPrismaStore {
  public readonly users = new Map<string, StoredUser>();
  public readonly authIdentities = new Map<string, StoredIdentity>();
  public readonly verifications: StoredVerification[] = [];
  public readonly otpChallenges = new Map<string, StoredOtpChallenge>();
  public readonly refreshTokens = new Map<string, StoredRefreshToken>();

  public toPrismaClient(): PrismaClient {
    const clientObj = {
      $disconnect: async () => undefined,
      $queryRaw: async () => [{ ok: 1 }],
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> =>
        fn(clientObj),
      otpChallenge: {
        findMany: async ({
          where,
        }: {
          where: { phoneE164: string; createdAt?: { gt: Date } };
        }) => {
          const gtMs = where.createdAt?.gt.getTime() ?? 0;
          return [...this.otpChallenges.values()]
            .filter(
              (c) =>
                c.phoneE164 === where.phoneE164 && c.createdAt.getTime() > gtMs,
            )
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
          where: {
            id?: string | { in: string[] };
            consumedAt?: Date | null;
            attempts?: number;
          };
          data: {
            expiresAt?: Date;
            consumedAt?: Date;
            attempts?: number | { increment: number };
          };
        }) => {
          let count = 0;
          for (const row of this.otpChallenges.values()) {
            if (typeof where.id === 'string' && row.id !== where.id) {
              continue;
            }
            if (
              typeof where.id === 'object' &&
              where.id !== null &&
              !where.id.in.includes(row.id)
            ) {
              continue;
            }
            if (
              Object.prototype.hasOwnProperty.call(where, 'consumedAt') &&
              row.consumedAt !== where.consumedAt
            ) {
              continue;
            }
            if (where.attempts !== undefined && row.attempts !== where.attempts) {
              continue;
            }
            if (data.expiresAt !== undefined) {
              row.expiresAt = data.expiresAt;
            }
            if (data.consumedAt !== undefined) {
              row.consumedAt = data.consumedAt;
            }
            if (typeof data.attempts === 'number') {
              row.attempts = data.attempts;
            } else if (typeof data.attempts === 'object' && data.attempts !== null) {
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
          where: {
            provider_providerSub: {
              provider: 'PHONE' | 'GOOGLE';
              providerSub: string;
            };
          };
        }) => {
          const key = `${where.provider_providerSub.provider}:${where.provider_providerSub.providerSub}`;
          return this.authIdentities.get(key) ?? null;
        },
        create: async ({
          data,
        }: {
          data: {
            userId: string;
            provider: 'PHONE' | 'GOOGLE';
            providerSub: string;
            identifier: string;
            verifiedAt?: Date | null;
          };
        }) => {
          const now = new Date();
          const record: StoredIdentity = {
            id: crypto.randomUUID(),
            userId: data.userId,
            provider: data.provider,
            providerSub: data.providerSub,
            identifier: data.identifier,
            verifiedAt: data.verifiedAt ?? null,
            createdAt: now,
            updatedAt: now,
          };
          this.authIdentities.set(`${record.provider}:${record.providerSub}`, record);
          return record;
        },
      },
      verification: {
        create: async ({
          data,
        }: {
          data: {
            userId: string;
            type: StoredVerification['type'];
            status: StoredVerification['status'];
            maskedTarget?: string | null;
            verifiedAt?: Date | null;
          };
        }) => {
          const now = new Date();
          const record: StoredVerification = {
            id: crypto.randomUUID(),
            userId: data.userId,
            type: data.type,
            status: data.status,
            maskedTarget: data.maskedTarget ?? null,
            verifiedAt: data.verifiedAt ?? null,
            createdAt: now,
            updatedAt: now,
          };
          this.verifications.push(record);
          return record;
        },
      },
      user: {
        findUnique: async ({
          where,
          include,
        }: {
          where: { id?: string; phoneE164?: string };
          include?: { verifications?: boolean };
        }) => {
          let found: StoredUser | undefined;
          if (where.id) {
            found = this.users.get(where.id);
          } else if (where.phoneE164) {
            found = [...this.users.values()].find(
              (u) => u.phoneE164 === where.phoneE164,
            );
          }
          if (!found) {
            return null;
          }
          if (include?.verifications) {
            return {
              ...found,
              verifications: this.verifications.filter((v) => v.userId === found.id),
            };
          }
          return { ...found };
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
            quotaTier: (data.quotaTier as 'FREE' | 'PRO' | undefined) ?? 'FREE',
            phoneVerified: Boolean(data.phoneVerified),
            emailVerified: Boolean(data.emailVerified),
            govtIdVerified: false,
            trustScore: (data.trustScore as number | undefined) ?? 50,
            lastActiveAt: (data.lastActiveAt as Date | null | undefined) ?? now,
            createdAt: now,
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
            const ident: StoredIdentity = {
              id: crypto.randomUUID(),
              userId: id,
              provider: nestedIdentity.create.provider,
              providerSub: nestedIdentity.create.providerSub,
              identifier: nestedIdentity.create.identifier,
              verifiedAt: nestedIdentity.create.verifiedAt ?? null,
              createdAt: now,
              updatedAt: now,
            };
            this.authIdentities.set(
              `${ident.provider}:${ident.providerSub}`,
              ident,
            );
          }

          const nestedVerif = data.verifications as
            | {
                create?: {
                  type: StoredVerification['type'];
                  status: StoredVerification['status'];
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
              updatedAt: now,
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
          if (!existing) {
            throw new Error('User not found');
          }
          for (const [k, v] of Object.entries(data)) {
            if (v !== undefined) {
              (existing as unknown as Record<string, unknown>)[k] = v;
            }
          }
          existing.updatedAt = new Date();
          if (include?.verifications) {
            return {
              ...existing,
              verifications: this.verifications.filter(
                (v) => v.userId === existing.id,
              ),
            };
          }
          return { ...existing };
        },
      },
      refreshToken: {
        create: async ({
          data,
        }: {
          data: Partial<StoredRefreshToken> & {
            userId: string;
            familyId: string;
            tokenHash: string;
            expiresAt: Date;
          };
        }) => {
          const row: StoredRefreshToken = {
            id: data.id ?? crypto.randomUUID(),
            userId: data.userId,
            familyId: data.familyId,
            tokenHash: data.tokenHash,
            replacedById: data.replacedById ?? null,
            deviceId: data.deviceId ?? null,
            ipAddress: data.ipAddress ?? null,
            userAgent: data.userAgent ?? null,
            expiresAt: data.expiresAt,
            revokedAt: data.revokedAt ?? null,
            revokeReason: data.revokeReason ?? null,
            createdAt: data.createdAt ?? new Date(),
          };
          this.refreshTokens.set(row.id, row);
          return { ...row };
        },
      },
    };

    return clientObj as unknown as PrismaClient;
  }
}

interface ReviewerHarness {
  readonly app: FastifyInstance;
  readonly db: InMemoryAuthPrismaStore;
  readonly smsCalls: SendOtpInput[];
  readonly logLines: string[];
}

async function createReviewerHarness(): Promise<ReviewerHarness> {
  const db = new InMemoryAuthPrismaStore();
  const redis = createInMemoryRedis();
  const queues = createInMemoryQueueRegistry();
  const s3 = createInMemoryS3Service();
  const googleVerifier = createMockGoogleTokenVerifier();
  const smsCalls: SendOtpInput[] = [];
  const logLines: string[] = [];

  const sink = new Writable({
    write(chunk, _encoding, callback) {
      const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      for (const line of text.split('\n')) {
        if (line.trim().length > 0) {
          logLines.push(line.trim());
        }
      }
      callback();
    },
  });

  const loggerInstance = createLogger({
    service: 'sellox-api',
    env: 'production',
    level: 'info',
    destination: sink,
  });

  const spyOtpProvider: OtpProviderAdapter = {
    name: 'msg91',
    async sendOtp(input: SendOtpInput): Promise<void> {
      smsCalls.push(input);
    },
  };

  const config = parseEnv(
    {
      ...makeBaseProdApiEnv(),
      APP_REVIEW_PHONE_E164: REVIEWER_PHONE,
      APP_REVIEW_STATIC_OTP: REVIEWER_STATIC_OTP,
    },
    'api',
  );

  const app = await buildApp({
    config,
    loggerInstance,
    prisma: db.toPrismaClient(),
    redis,
    queues,
    s3,
    auth: {
      otpProvider: spyOtpProvider,
      googleVerifier,
    },
  });

  return { app, db, smsCalls, logLines };
}

describe('PS-05: Scoped Google Play Reviewer Test Credential (Zero Global OTP Bypass)', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const instance = openApps.pop();
      if (instance) {
        await instance.close();
      }
    }
  });

  it('rejects partial config, rejects trivial static OTPs in production, and redacts APP_REVIEW_STATIC_OTP in Pino logs', () => {
    // 1. Phone set without static OTP
    expect(() =>
      parseEnv(
        {
          ...makeBaseProdApiEnv(),
          APP_REVIEW_PHONE_E164: REVIEWER_PHONE,
        },
        'api',
      ),
    ).toThrowError(
      new RegExp(
        'APP_REVIEW_PHONE_E164 and APP_REVIEW_STATIC_OTP must both be set together or both omitted',
      ),
    );

    // 2. Static OTP set without phone (or empty string phone)
    expect(() =>
      parseEnv(
        {
          ...makeBaseProdApiEnv(),
          APP_REVIEW_PHONE_E164: '',
          APP_REVIEW_STATIC_OTP: REVIEWER_STATIC_OTP,
        },
        'api',
      ),
    ).toThrow(EnvValidationError);

    // 3. Trivial codes (including 123456) rejected in NODE_ENV=production
    for (const trivialCode of FORBIDDEN_PROD_APP_REVIEW_OTPS) {
      expect(() =>
        parseEnv(
          {
            ...makeBaseProdApiEnv(),
            APP_REVIEW_PHONE_E164: REVIEWER_PHONE,
            APP_REVIEW_STATIC_OTP: trivialCode,
          },
          'api',
        ),
      ).toThrow(/APP_REVIEW_STATIC_OTP cannot use a trivial code/);
    }

    // 4. Empty strings on both fields are treated as undefined
    const omitted = parseEnv(
      {
        ...makeBaseProdApiEnv(),
        APP_REVIEW_PHONE_E164: '',
        APP_REVIEW_STATIC_OTP: '   ',
      },
      'api',
    );
    expect(omitted.APP_REVIEW_PHONE_E164).toBeUndefined();
    expect(omitted.APP_REVIEW_STATIC_OTP).toBeUndefined();

    // 5. Pino redaction on config dumps
    const chunks: string[] = [];
    const sink = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk));
        cb();
      },
    });
    const logger = createLogger({
      service: 'sellox-api',
      env: 'production',
      level: 'info',
      destination: sink,
    });
    const validProd = parseEnv(
      {
        ...makeBaseProdApiEnv(),
        APP_REVIEW_PHONE_E164: REVIEWER_PHONE,
        APP_REVIEW_STATIC_OTP: REVIEWER_STATIC_OTP,
      },
      'api',
    );
    logger.info({ config: { ...validProd } }, 'config_dump');
    const serialized = chunks.join('');
    expect(serialized).not.toContain(REVIEWER_STATIC_OTP);
    const parsedLog = JSON.parse(serialized.trim()) as {
      config: Record<string, unknown>;
    };
    expect(parsedLog.config.APP_REVIEW_STATIC_OTP).toBe(DEFAULT_REDACT_CENSOR);
  });

  it('issues hashed static OTP for APP_REVIEW_PHONE_E164 without SMS dispatch, logs audit event safely, rejects wrong codes, and verifies static OTP', async () => {
    const { app, db, smsCalls, logLines } = await createReviewerHarness();
    openApps.push(app);

    // 1. Request OTP for the dedicated Google Play reviewer phone number
    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: REVIEWER_PHONE },
    });
    expect(reqRes.statusCode).toBe(200);
    const challenge = OtpRequestResponseSchema.parse(reqRes.json().data);
    expect(challenge.maskedPhone).toBe('+91******0111');

    // External SMS gateway MUST NOT be called for the Play reviewer account
    expect(smsCalls).toHaveLength(0);

    // Stored challenge uses exact HMAC-SHA256 hash of staticOtp (never plaintext)
    const storedChallenge = db.otpChallenges.get(challenge.challengeId);
    expect(storedChallenge).toBeDefined();
    expect(storedChallenge?.codeHash).not.toBe(REVIEWER_STATIC_OTP);
    expect(storedChallenge?.codeHash).toBe(
      hashOtpCode(app.config.JWT_REFRESH_PEPPER, REVIEWER_PHONE, REVIEWER_STATIC_OTP),
    );

    // Structured audit log emitted with event='app_review_otp_issued' and zero OTP/raw-phone leak
    const rawCombinedLogs = logLines.join('\n');
    expect(rawCombinedLogs).not.toContain(REVIEWER_STATIC_OTP);
    expect(rawCombinedLogs).not.toContain(REVIEWER_PHONE);
    const auditEntry = logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .find((entry) => entry.event === 'app_review_otp_issued');
    expect(auditEntry).toBeDefined();
    expect(auditEntry?.challengeId).toBe(challenge.challengeId);
    expect(auditEntry?.maskedPhone).toBe('+91******0111');

    // 2. Wrong OTP code ('000000') is rejected with 400 OTP_INVALID
    const wrongVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: {
        challengeId: challenge.challengeId,
        otp: '000000',
      },
    });
    expect(wrongVerify.statusCode).toBe(400);
    expect(ApiErrorEnvelopeSchema.parse(wrongVerify.json()).error.code).toBe(
      'OTP_INVALID',
    );
    expect(db.otpChallenges.get(challenge.challengeId)?.attempts).toBe(1);

    // 3. Correct static OTP succeeds and establishes an authenticated session
    const okVerify = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: {
        challengeId: challenge.challengeId,
        otp: REVIEWER_STATIC_OTP,
      },
    });
    expect(okVerify.statusCode).toBe(200);
    const session = AuthSessionResponseSchema.parse(okVerify.json().data);
    expect(session.isNewUser).toBe(true);
    expect(session.user.phoneMasked).toBe('+91******0111');
    expect(session.user.verifications).toContain('PHONE');
    expect(session.accessToken.length).toBeGreaterThan(20);
    expect(session.refreshToken.startsWith('sx_rt_')).toBe(true);
  });

  it('keeps 5-attempt lockout and 3/15m rate limiting intact for APP_REVIEW_PHONE_E164', async () => {
    const { app } = await createReviewerHarness();
    openApps.push(app);

    const req1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: REVIEWER_PHONE },
    });
    expect(req1.statusCode).toBe(200);
    const challenge1Id = req1.json().data.challengeId as string;

    // 4 failed attempts -> 400 OTP_INVALID, 5th failed attempt -> 429 OTP_TOO_MANY_ATTEMPTS
    for (let i = 1; i <= 4; i += 1) {
      const fail = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/verify',
        payload: { challengeId: challenge1Id, otp: '000000' },
      });
      expect(fail.statusCode).toBe(400);
    }
    const fifthFail = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId: challenge1Id, otp: '000000' },
    });
    expect(fifthFail.statusCode).toBe(429);
    expect(ApiErrorEnvelopeSchema.parse(fifthFail.json()).error.code).toBe(
      'OTP_TOO_MANY_ATTEMPTS',
    );

    // Locked challenge still rejects even the valid static OTP
    const lockedWithStatic = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId: challenge1Id, otp: REVIEWER_STATIC_OTP },
    });
    expect(lockedWithStatic.statusCode).toBe(429);

    // Requests #2 and #3 succeed; request #4 in 15m window hits 429 rate limit
    const req2 = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: REVIEWER_PHONE },
    });
    const req3 = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: REVIEWER_PHONE },
    });
    const req4 = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: REVIEWER_PHONE },
    });
    expect(req2.statusCode).toBe(200);
    expect(req3.statusCode).toBe(200);
    expect(req4.statusCode).toBe(429);
    expect(ApiErrorEnvelopeSchema.parse(req4.json()).error.code).toBe(
      'OTP_TOO_MANY_ATTEMPTS',
    );
  });

  it('never accepts APP_REVIEW_STATIC_OTP for non-reviewer phone numbers (+919847012345) and dispatches SMS normally', async () => {
    const { app, smsCalls } = await createReviewerHarness();
    openApps.push(app);

    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: NORMAL_USER_PHONE },
    });
    expect(reqRes.statusCode).toBe(200);
    const challenge = OtpRequestResponseSchema.parse(reqRes.json().data);

    // Normal phone number MUST dispatch via external SMS OTP provider
    expect(smsCalls).toHaveLength(1);
    const dispatched = smsCalls[0];
    expect(dispatched?.phoneE164).toBe(NORMAL_USER_PHONE);
    expect(dispatched?.challengeId).toBe(challenge.challengeId);
    expect(dispatched?.code).toMatch(/^\d{6}$/);
    expect(dispatched?.code).not.toBe(REVIEWER_STATIC_OTP);

    // Presenting APP_REVIEW_STATIC_OTP for a non-reviewer phone MUST fail (zero global bypass!)
    const staticAttempt = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: {
        challengeId: challenge.challengeId,
        otp: REVIEWER_STATIC_OTP,
      },
    });
    expect(staticAttempt.statusCode).toBe(400);
    expect(ApiErrorEnvelopeSchema.parse(staticAttempt.json()).error.code).toBe(
      'OTP_INVALID',
    );

    // Presenting the actual CSPRNG SMS OTP succeeds normally
    const realAttempt = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: {
        challengeId: challenge.challengeId,
        otp: dispatched?.code ?? '',
      },
    });
    expect(realAttempt.statusCode).toBe(200);
    const session = AuthSessionResponseSchema.parse(realAttempt.json().data);
    expect(session.user.phoneMasked).toBe('+91******2345');
  });
});
