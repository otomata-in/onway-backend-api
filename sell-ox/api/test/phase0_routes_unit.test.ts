import crypto from 'node:crypto';
import {
  AuthSessionResponseSchema,
  CategoryNodeDtoSchema,
  HealthStatusDtoSchema,
  LocalityDtoSchema,
  MetaLegalDtoSchema,
  MetaVersionDtoSchema,
  ModeSummaryDtoSchema,
  OtpRequestResponseSchema,
  ReadinessStatusDtoSchema,
  RefreshResponseSchema,
  UserDeviceDtoSchema,
  UserMeDtoSchema,
} from '@sellox/contracts';
import {
  ApiErrorEnvelopeSchema,
  CategorySchemaDtoSchema,
} from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type DispatchedOtpRecord,
  type InMemoryRedis,
  type InMemoryS3Service,
  type MockGoogleTokenVerifier,
  REDIS_KEYS,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  createMockGoogleTokenVerifier,
  isOtpBypassMatch,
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
  isDealer: boolean;
  quotaTier: 'FREE' | 'PRO';
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  trustScore: number;
  alertPrefs: Record<string, unknown>;
  privacyPrefs: Record<string, unknown>;
  quietHours: Record<string, unknown> | null;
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

interface StoredNotification {
  id: string;
  userId: string;
  type: string;
  titleEn: string;
  titleMl: string;
  bodyEn: string;
  bodyMl: string;
  deepLink: string | null;
  dataJson: Record<string, unknown>;
  dedupKey: string | null;
  createdAt: Date;
}

interface StoredDevice {
  id: string;
  userId: string;
  platform: 'ANDROID' | 'IOS' | 'WEB';
  pushToken: string;
  deviceKey: string | null;
  appVersion: string | null;
  locale: 'en' | 'ml';
  pushEnabled: boolean;
  lastSeenAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredCategory {
  id: string;
  key: string;
  modeKey: string;
  parentId: string | null;
  nameEn: string;
  nameMl: string;
  iconKey: string;
  sortOrder: number;
  enabled: boolean;
  allowsSale: boolean;
  allowsRent: boolean;
  allowsGiveaway: boolean;
  schemaVersion: number;
  schemaJson: Record<string, unknown>;
}

interface StoredLocality {
  id: string;
  slug: string;
  nameEn: string;
  nameMl: string;
  aliases: string[];
  district: string;
  state: string;
  lat: number;
  lng: number;
  defaultRadiusM: number;
  isServiceActive: boolean;
  launchPhase: number;
  popularityRank: number;
  activeListingsCount: number;
}

class InMemoryPrismaStore {
  public failPostgresProbe = false;
  public modeFindManyCalls = 0;
  public categoryFindManyCalls = 0;

  public readonly users = new Map<string, StoredUser>();
  public readonly authIdentities = new Map<string, StoredIdentity>();
  public readonly verifications: StoredVerification[] = [];
  public readonly otpChallenges = new Map<string, StoredOtpChallenge>();
  public readonly refreshTokens = new Map<string, StoredRefreshToken>();
  public readonly notifications: StoredNotification[] = [];
  public readonly devices = new Map<string, StoredDevice>();
  public readonly categories = new Map<string, StoredCategory>();
  public readonly localities: StoredLocality[] = [];

  constructor() {
    const motorsBikeId = '10000000-0000-4000-8000-000000000001';
    const motorsDisabledId = '10000000-0000-4000-8000-000000000002';

    this.categories.set('motors.bike', {
      id: motorsBikeId,
      key: 'motors.bike',
      modeKey: 'motors',
      parentId: null,
      nameEn: 'Motorcycles & Bikes',
      nameMl: 'ബൈക്കുകൾ',
      iconKey: 'two_wheeler',
      sortOrder: 1,
      enabled: true,
      allowsSale: true,
      allowsRent: false,
      allowsGiveaway: true,
      schemaVersion: 1,
      schemaJson: {
        categoryKey: 'motors.bike',
        modeKey: 'motors',
        schemaVersion: 1,
        name: { en: 'Motorcycles & Bikes', ml: 'ബൈക്കുകൾ' },
        allowedListingTypes: ['SALE', 'GIVEAWAY'],
        requiresCondition: true,
        supportsBoundary: false,
        fields: [
          {
            key: 'brand',
            type: 'string',
            label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
            requiredForPublish: true,
            validation: { minLength: 2, maxLength: 40 },
          },
          {
            key: 'year',
            type: 'integer',
            label: { en: 'Manufacture Year', ml: 'നിർമ്മാണ വർഷം' },
            requiredForPublish: true,
            validation: { min: 1970, max: 2027 },
          },
        ],
        facets: [
          {
            fieldKey: 'year',
            filterType: 'range',
            priority: 1,
            quickChip: true,
          },
        ],
        cardSlots: [
          {
            fieldKey: 'year',
            formatTemplate: { en: '{{year}}', ml: '{{year}}' },
            iconKey: 'calendar',
          },
        ],
        detailSections: [],
        sellSteps: [],
      },
    });

    this.categories.set('motors.legacy_disabled', {
      id: motorsDisabledId,
      key: 'motors.legacy_disabled',
      modeKey: 'motors',
      parentId: null,
      nameEn: 'Disabled Category',
      nameMl: 'നിർജ്ജീവ വിഭാഗം',
      iconKey: 'block',
      sortOrder: 99,
      enabled: false,
      allowsSale: true,
      allowsRent: false,
      allowsGiveaway: false,
      schemaVersion: 1,
      schemaJson: {},
    });

    this.localities.push(
      {
        id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        slug: 'tvm-kazhakkoottam',
        nameEn: 'Kazhakkoottam',
        nameMl: 'കഴക്കൂട്ടം',
        aliases: ['kazhakootam', 'technopark', 'tvm techpark'],
        district: 'Thiruvananthapuram',
        state: 'Kerala',
        lat: 8.5667,
        lng: 76.8731,
        defaultRadiusM: 5000,
        isServiceActive: true,
        launchPhase: 1,
        popularityRank: 1,
        activeListingsCount: 42,
      },
      {
        id: 'a47ac10b-58cc-4372-a567-0e02b2c3d480',
        slug: 'kochi-kakkanad',
        nameEn: 'Kakkanad',
        nameMl: 'കാക്കനാട്',
        aliases: ['infopark', 'ernakulam'],
        district: 'Ernakulam',
        state: 'Kerala',
        lat: 10.0159,
        lng: 76.3419,
        defaultRadiusM: 5000,
        isServiceActive: false,
        launchPhase: 3,
        popularityRank: 2,
        activeListingsCount: 0,
      },
    );
  }

  public toPrismaClient(): PrismaClient {

    const handleQueryRaw = async (
      strings: TemplateStringsArray,
      ...values: unknown[]
    ): Promise<unknown[]> => {
      const sqlText = strings.join(' ? ');

      if (sqlText.includes('SELECT 1 AS ok')) {
        if (this.failPostgresProbe) {
          throw new Error('ECONNREFUSED postgres:5436');
        }
        return [{ ok: 1 }];
      }

      if (sqlText.includes('FROM public.localities')) {
        const districtFilter =
          typeof values[0] === 'string' ? values[0].toLowerCase() : null;
        const qNorm = typeof values[2] === 'string' ? values[2].toLowerCase() : null;
        const limitVal =
          typeof values[values.length - 1] === 'number'
            ? (values[values.length - 1] as number)
            : 10;

        const matched = this.localities
          .filter((loc) => {
            if (districtFilter && loc.district.toLowerCase() !== districtFilter) {
              return false;
            }
            if (!qNorm) {
              return true;
            }
            return (
              loc.nameEn.toLowerCase().includes(qNorm) ||
              loc.nameMl.includes(qNorm) ||
              loc.aliases.some((a) => a.toLowerCase().includes(qNorm))
            );
          })
          .sort((a, b) => {
            if (a.isServiceActive !== b.isServiceActive) {
              return a.isServiceActive ? -1 : 1;
            }
            const aTvm = a.district.toLowerCase() === 'thiruvananthapuram' ? 0 : 1;
            const bTvm = b.district.toLowerCase() === 'thiruvananthapuram' ? 0 : 1;
            if (aTvm !== bTvm) {
              return aTvm - bTvm;
            }
            return a.popularityRank - b.popularityRank;
          })
          .slice(0, limitVal);

        return matched.map((loc) => ({
          id: loc.id,
          nameEn: loc.nameEn,
          nameMl: loc.nameMl,
          district: loc.district,
          state: loc.state,
          lat: loc.lat,
          lng: loc.lng,
          defaultRadiusM: loc.defaultRadiusM,
          activeListingsCount: loc.activeListingsCount,
        }));
      }

      if (sqlText.includes('FROM public.refresh_tokens')) {
        if (sqlText.includes('WHERE token_hash =')) {
          const hash = String(values[0] ?? '');
          const found = [...this.refreshTokens.values()].filter(
            (t) => t.tokenHash === hash,
          );
          return found.map((t) => ({ ...t }));
        }
        if (sqlText.includes('WHERE family_id =')) {
          const familyId = String(values[0] ?? '');
          const found = [...this.refreshTokens.values()]
            .filter((t) => t.familyId === familyId)
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
          return found.map((t) => ({ ...t }));
        }
      }

      throw new Error(`Unhandled $queryRaw in test double: ${sqlText}`);
    };

    const clientObj = {
      $disconnect: async () => undefined,
      $queryRaw: handleQueryRaw,
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
        return fn(clientObj);
      },
      mode: {
        findMany: async () => {
          this.modeFindManyCalls += 1;
          return [];
        },
      },
      category: {
        findMany: async () => {
          this.categoryFindManyCalls += 1;
          return [...this.categories.values()];
        },
        findUnique: async ({ where }: { where: { key: string } }) => {
          return this.categories.get(where.key) ?? null;
        },
      },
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
        create: async ({ data }: { data: Partial<StoredOtpChallenge> & { id: string; phoneE164: string; codeHash: string; expiresAt: Date } }) => {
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
            } else if (
              typeof data.attempts === 'object' &&
              data.attempts !== null
            ) {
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
          where: { id?: string; phoneE164?: string; email?: string };
          include?: { verifications?: boolean | object };
        }) => {
          let found: StoredUser | undefined;
          if (where.id) {
            found = this.users.get(where.id);
          } else if (where.phoneE164) {
            found = [...this.users.values()].find(
              (u) => u.phoneE164 === where.phoneE164,
            );
          } else if (where.email) {
            const targetEmail = where.email.toLowerCase();
            found = [...this.users.values()].find(
              (u) => u.email?.toLowerCase() === targetEmail,
            );
          }
          if (!found) {
            return null;
          }
          if (include?.verifications) {
            return {
              ...found,
              verifications: this.verifications.filter(
                (v) => v.userId === found.id,
              ),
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
            preferredModeKey:
              (data.preferredModeKey as string | undefined) ?? 'all',
            isDealer: false,
            quotaTier:
              (data.quotaTier as 'FREE' | 'PRO' | undefined) ?? 'FREE',
            phoneVerified: Boolean(data.phoneVerified),
            emailVerified: Boolean(data.emailVerified),
            govtIdVerified: false,
            trustScore: (data.trustScore as number | undefined) ?? 50,
            alertPrefs: {
              pushEnabled: true,
              priceDropEnabled: true,
              digestHourIst: 8,
            },
            privacyPrefs: {
              defaultPrecision: 'APPROXIMATE',
              showPhoneOnListing: false,
              lowDataMode: false,
            },
            quietHours: null,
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
        findUnique: async ({ where }: { where: { tokenHash?: string; id?: string } }) => {
          if (where.id) {
            return this.refreshTokens.get(where.id) ?? null;
          }
          if (where.tokenHash) {
            return (
              [...this.refreshTokens.values()].find(
                (t) => t.tokenHash === where.tokenHash,
              ) ?? null
            );
          }
          return null;
        },
        create: async ({ data }: { data: Partial<StoredRefreshToken> & { userId: string; familyId: string; tokenHash: string; expiresAt: Date } }) => {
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
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<StoredRefreshToken>;
        }) => {
          const existing = this.refreshTokens.get(where.id);
          if (!existing) {
            throw new Error('RefreshToken not found');
          }
          Object.assign(existing, data);
          return { ...existing };
        },
        updateMany: async ({
          where,
          data,
        }: {
          where: {
            userId?: string;
            familyId?: string | { in: string[] };
            revokedAt?: Date | null;
          };
          data: Partial<StoredRefreshToken>;
        }) => {
          let count = 0;
          for (const row of this.refreshTokens.values()) {
            if (where.userId !== undefined && row.userId !== where.userId) {
              continue;
            }
            if (
              typeof where.familyId === 'string' &&
              row.familyId !== where.familyId
            ) {
              continue;
            }
            if (
              typeof where.familyId === 'object' &&
              where.familyId !== null &&
              !where.familyId.in.includes(row.familyId)
            ) {
              continue;
            }
            if (
              Object.prototype.hasOwnProperty.call(where, 'revokedAt') &&
              row.revokedAt !== where.revokedAt
            ) {
              continue;
            }
            Object.assign(row, data);
            count += 1;
          }
          return { count };
        },
      },
      notification: {
        upsert: async ({
          where,
          create,
        }: {
          where: { userId_dedupKey: { userId: string; dedupKey: string } };
          update: Record<string, unknown>;
          create: Omit<StoredNotification, 'id' | 'createdAt'>;
        }) => {
          const existing = this.notifications.find(
            (n) =>
              n.userId === where.userId_dedupKey.userId &&
              n.dedupKey === where.userId_dedupKey.dedupKey,
          );
          if (existing) {
            return existing;
          }
          const created: StoredNotification = {
            ...create,
            id: crypto.randomUUID(),
            createdAt: new Date(),
          };
          this.notifications.push(created);
          return created;
        },
      },
      listing: {
        count: async () => 2,
      },
      savedSearch: {
        count: async () => 1,
      },
      listingMedia: {
        findUnique: async () => null,
      },
      device: {
        findUnique: async ({ where }: { where: { pushToken: string } }) => {
          return (
            [...this.devices.values()].find(
              (d) => d.pushToken === where.pushToken,
            ) ?? null
          );
        },
        findFirst: async ({
          where,
        }: {
          where: {
            id?: string;
            userId?: string;
            deviceKey?: string;
            revokedAt?: Date | null;
          };
        }) => {
          return (
            [...this.devices.values()].find((d) => {
              if (where.id !== undefined && d.id !== where.id) {
                return false;
              }
              if (where.userId !== undefined && d.userId !== where.userId) {
                return false;
              }
              if (
                where.deviceKey !== undefined &&
                d.deviceKey !== where.deviceKey
              ) {
                return false;
              }
              if (
                Object.prototype.hasOwnProperty.call(where, 'revokedAt') &&
                d.revokedAt !== where.revokedAt
              ) {
                return false;
              }
              return true;
            }) ?? null
          );
        },
        create: async ({
          data,
        }: {
          data: {
            userId: string;
            deviceKey?: string | null;
            pushToken: string;
            platform: 'ANDROID' | 'IOS' | 'WEB';
            appVersion?: string | null;
            locale?: 'en' | 'ml';
            pushEnabled?: boolean;
            lastSeenAt?: Date;
          };
        }) => {
          const now = new Date();
          const row: StoredDevice = {
            id: crypto.randomUUID(),
            userId: data.userId,
            platform: data.platform,
            pushToken: data.pushToken,
            deviceKey: data.deviceKey ?? null,
            appVersion: data.appVersion ?? null,
            locale: data.locale ?? 'en',
            pushEnabled: data.pushEnabled ?? true,
            lastSeenAt: data.lastSeenAt ?? now,
            revokedAt: null,
            createdAt: now,
            updatedAt: now,
          };
          this.devices.set(row.id, row);
          return { ...row };
        },
        update: async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<StoredDevice>;
        }) => {
          const existing = this.devices.get(where.id);
          if (!existing) {
            throw new Error('Device not found');
          }
          Object.assign(existing, data, { updatedAt: new Date() });
          return { ...existing };
        },
        updateMany: async ({
          where,
          data,
        }: {
          where: {
            userId: string;
            revokedAt: null;
            OR: Array<{ deviceKey?: string; id?: string }>;
          };
          data: Partial<StoredDevice>;
        }) => {
          let count = 0;
          for (const d of this.devices.values()) {
            if (d.userId !== where.userId || d.revokedAt !== null) {
              continue;
            }
            const matchesOr = where.OR.some(
              (clause) =>
                (clause.deviceKey !== undefined &&
                  d.deviceKey === clause.deviceKey) ||
                (clause.id !== undefined && d.id === clause.id),
            );
            if (!matchesOr) {
              continue;
            }
            Object.assign(d, data, { updatedAt: new Date() });
            count += 1;
          }
          return { count };
        },
        delete: async ({ where }: { where: { id: string } }) => {
          const existing = this.devices.get(where.id);
          this.devices.delete(where.id);
          return existing;
        },
      },
    };

    return clientObj as unknown as PrismaClient;
  }
}

interface Phase0Harness {
  readonly app: FastifyInstance;
  readonly db: InMemoryPrismaStore;
  readonly redis: InMemoryRedis;
  readonly s3: InMemoryS3Service;
  readonly googleVerifier: MockGoogleTokenVerifier;
  readonly dispatchedOtps: DispatchedOtpRecord[];
}

async function createPhase0TestHarness(
  extraEnv?: Record<string, string>,
): Promise<Phase0Harness> {
  const db = new InMemoryPrismaStore();
  const redis = createInMemoryRedis();
  const queues = createInMemoryQueueRegistry();
  const s3 = createInMemoryS3Service();
  const googleVerifier = createMockGoogleTokenVerifier();
  const dispatchedOtps: DispatchedOtpRecord[] = [];

  const app = await buildApp({
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: 'postgresql://sellox:sellox@localhost:5436/sellox_test',
      REDIS_URL: 'redis://localhost:6382/0',
      JWT_ACCESS_SECRET: 'phase0-jwt-access-secret-minimum-32-characters!!',
      JWT_REFRESH_PEPPER: 'phase0-jwt-refresh-pepper-minimum-32-chars-val!!',
      LOCATION_FUZZ_SECRET: 'phase0-location-fuzz-secret-minimum-32-chars!!',
      S3_ENDPOINT: 'http://localhost:9020',
      S3_REGION: 'auto',
      S3_BUCKET: 'sellox-media',
      S3_ACCESS_KEY_ID: 'selloxminio',
      S3_SECRET_ACCESS_KEY: 'selloxminiopassword',
      CDN_BASE_URL: 'http://localhost:9020/sellox-media',
      MCP_PUBLIC_BASE_URL: 'http://localhost:4200',
      API_INTERNAL_BASE_URL: 'http://localhost:4100',
      MCP_INTERNAL_SERVICE_TOKEN: 'phase0-mcp-internal-service-token-min-32-chars!!',
      MAP_TILE_URL: 'https://tiles.onwaymarket.in/light/{z}/{x}/{y}.png',
      MAP_DARK_TILE_URL: 'https://tiles.onwaymarket.in/dark/{z}/{x}/{y}.png',
      MAP_TILE_ATTRIBUTION: '© OpenStreetMap contributors',
      GRIEVANCE_OFFICER_NAME: 'Meera Krishnan',
      GRIEVANCE_OFFICER_EMAIL: 'grievance@sellox.app',
      ...extraEnv,
    },
    logger: false,
    prisma: db.toPrismaClient(),
    redis,
    queues,
    s3,
    auth: {
      googleVerifier,
      onConsoleOtpDispatch: (rec) => {
        dispatchedOtps.push(rec);
      },
    },
  });

  return { app, db, redis, s3, googleVerifier, dispatchedOtps };
}

describe('P0-API-02 & P0-API-03: Health, Meta, Modes/Categories/Localities, Auth & Me Routes', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const instance = openApps.pop();
      if (instance) {
        await instance.close();
      }
    }
  });

  it('serves /health, /healthz, and /readyz (200 healthy vs 503 degraded component map)', async () => {
    const { app, db } = await createPhase0TestHarness();
    openApps.push(app);

    for (const path of ['/health', '/healthz'] as const) {
      const res = await app.inject({ method: 'GET', url: path });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { data: unknown; meta: { requestId: string } };
      const parsed = HealthStatusDtoSchema.parse(body.data);
      expect(parsed.status).toBe('ok');
      expect(parsed.service).toBe('sellox-api');
      expect(typeof body.meta.requestId).toBe('string');
    }

    const readyOk = await app.inject({ method: 'GET', url: '/readyz' });
    expect(readyOk.statusCode).toBe(200);
    const parsedReady = ReadinessStatusDtoSchema.parse(readyOk.json().data);
    expect(parsedReady.status).toBe('ready');
    expect(parsedReady.checks.postgres.ok).toBe(true);
    expect(parsedReady.checks.redis.ok).toBe(true);
    expect(parsedReady.checks.storage.ok).toBe(true);

    // Simulate Postgres outage -> 503 UPSTREAM_UNAVAILABLE with component map
    db.failPostgresProbe = true;
    const readyDegraded = await app.inject({
      method: 'GET',
      url: '/readyz',
      headers: { 'accept-language': 'ml' },
    });
    expect(readyDegraded.statusCode).toBe(503);
    expect(readyDegraded.headers['retry-after']).toBe('5');

    const degradedJson = readyDegraded.json() as {
      data: unknown;
      error: unknown;
    };
    const parsedErr = ApiErrorEnvelopeSchema.parse(degradedJson);
    expect(parsedErr.error.code).toBe('UPSTREAM_UNAVAILABLE');
    expect(parsedErr.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'postgres', issue: 'not_ready' }),
      ]),
    );

    const parsedDegradedData = ReadinessStatusDtoSchema.parse(degradedJson.data);
    expect(parsedDegradedData.status).toBe('not_ready');
    expect(parsedDegradedData.checks.postgres.ok).toBe(false);
    expect(parsedDegradedData.checks.redis.ok).toBe(true);
    expect(parsedDegradedData.checks.storage.ok).toBe(true);
  });

  it('serves /v1/meta/version (Technopark center, tile URLs, forceUpdate) and /v1/meta/legal in en & ml', async () => {
    const { app } = await createPhase0TestHarness({
      AI_PROVIDER: 'mock',
      FEATURE_MCP_WRITES: 'false',
      OAUTH_ENABLED: 'false',
    });
    openApps.push(app);

    const verCurrent = await app.inject({
      method: 'GET',
      url: '/v1/meta/version?platform=android&appVersion=1.0.0',
    });
    expect(verCurrent.statusCode).toBe(200);
    expect(verCurrent.headers['cache-control']).toBe('public, max-age=60');
    const verData = verCurrent.json().data;
    MetaVersionDtoSchema.parse(verData);
    expect(verData.forceUpdate).toBe(false);
    expect(verData.minSupportedAppVersion).toBe('1.0.0');
    expect(verData.latestAppVersion).toBe('1.0.0');
    expect(verData.mapTileUrl).toBe('https://tiles.onwaymarket.in/light/{z}/{x}/{y}.png');
    expect(verData.mapDarkTileUrl).toBe('https://tiles.onwaymarket.in/dark/{z}/{x}/{y}.png');
    expect(verData.defaultCenter).toEqual({ lat: 8.5581, lng: 76.8816 });
    expect(verData.features.mcpWritesEnabled).toBe(false);
    expect(verData.features.oauthEnabled).toBe(false);
    expect(verData.features.aiDraftEnabled).toBe(true);

    const verOutdated = await app.inject({
      method: 'GET',
      url: '/v1/meta/version?platform=ios&appVersion=0.9.4',
    });
    expect(verOutdated.statusCode).toBe(200);
    expect(verOutdated.json().data.forceUpdate).toBe(true);

    // Legal in English
    const legalEn = await app.inject({
      method: 'GET',
      url: '/v1/meta/legal',
      headers: { 'accept-language': 'en' },
    });
    expect(legalEn.statusCode).toBe(200);
    const legalEnData = legalEn.json().data;
    MetaLegalDtoSchema.parse(legalEnData);
    expect(legalEnData.locale).toBe('en');
    expect(legalEnData.grievanceOfficer.name).toBe('Meera Krishnan');
    expect(legalEnData.grievanceOfficer.email).toBe('grievance@sellox.app');
    expect(legalEnData.grievanceOfficer.acknowledgementHours).toBe(24);
    expect(legalEnData.grievanceOfficer.resolutionDays).toBe(15);
    expect(legalEnData.localized.privacyPolicyTitle).toContain('Privacy Policy');

    // Legal in Malayalam
    const legalMl = await app.inject({
      method: 'GET',
      url: '/v1/meta/legal',
      headers: { 'accept-language': 'ml' },
    });
    expect(legalMl.statusCode).toBe(200);
    const legalMlData = legalMl.json().data;
    MetaLegalDtoSchema.parse(legalMlData);
    expect(legalMlData.locale).toBe('ml');
    expect(legalMlData.localized.privacyPolicyTitle).toContain('സ്വകാര്യതാ നയം');
    expect(legalMlData.localized.prohibitedItemsTitle).toContain('നിരോധിത ഇനങ്ങളും');
  });

  it('caches /v1/modes in Redis (cfg:modes:v1, 300s TTL), returns ETag -> 304, and serves categories, schema, and localities', async () => {
    const { app, db, redis } = await createPhase0TestHarness();
    openApps.push(app);

    // 1. Modes fetch populates cfg:modes:v1 with 300s TTL and weak ETag
    const modesRes1 = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: { 'accept-language': 'en' },
    });
    expect(modesRes1.statusCode).toBe(200);
    expect(modesRes1.headers['cache-control']).toBe('public, max-age=300');
    const etag = modesRes1.headers.etag;
    expect(typeof etag).toBe('string');
    expect(etag).toMatch(/^W\/"modes-[0-9a-f]+"$/);

    const modesList = (modesRes1.json().data as unknown[]).map((m) =>
      ModeSummaryDtoSchema.parse(m),
    );
    expect(modesList).toHaveLength(6);
    expect(modesList.map((m) => m.key)).toEqual([
      'all',
      'real_estate',
      'motors',
      'gadgets',
      'appliances',
      'furniture',
    ]);
    expect(db.modeFindManyCalls).toBe(1);
    expect(await redis.get(REDIS_KEYS.MODES_V1)).not.toBeNull();
    expect(await redis.ttl(REDIS_KEYS.MODES_V1)).toBe(300);

    // 2. Conditional request with If-None-Match returns 304 Not Modified and hits Redis cache (0 extra DB calls)
    const modes304 = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: {
        'accept-language': 'en',
        'if-none-match': String(etag),
      },
    });
    expect(modes304.statusCode).toBe(304);
    expect(modes304.body).toBe('');
    expect(db.modeFindManyCalls).toBe(1);

    // 3. Different locale ('ml') produces a distinct ETag and Malayalam localized mode names
    const modesMl = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: {
        'accept-language': 'ml',
        'if-none-match': String(etag),
      },
    });
    expect(modesMl.statusCode).toBe(200);
    expect(modesMl.headers.etag).not.toBe(etag);
    expect(modesMl.json().data[0].name).toBe('എല്ലാം');

    // 4. Categories list & dynamic schema + 404 on unknown/disabled category
    const catsRes = await app.inject({
      method: 'GET',
      url: '/v1/categories?mode=motors',
    });
    expect(catsRes.statusCode).toBe(200);
    const catsData = (catsRes.json().data as unknown[]).map((c) =>
      CategoryNodeDtoSchema.parse(c),
    );
    expect(catsData).toHaveLength(1);
    expect(catsData[0]?.key).toBe('motors.bike');

    const schemaRes = await app.inject({
      method: 'GET',
      url: '/v1/categories/motors.bike/schema',
    });
    expect(schemaRes.statusCode).toBe(200);
    const parsedSchema = CategorySchemaDtoSchema.parse(schemaRes.json().data);
    expect(parsedSchema.categoryKey).toBe('motors.bike');
    expect(parsedSchema.fields).toHaveLength(2);

    const schema304 = await app.inject({
      method: 'GET',
      url: '/v1/categories/motors.bike/schema',
      headers: { 'if-none-match': String(schemaRes.headers.etag) },
    });
    expect(schema304.statusCode).toBe(304);

    const disabledSchemaRes = await app.inject({
      method: 'GET',
      url: '/v1/categories/motors.legacy_disabled/schema',
    });
    expect(disabledSchemaRes.statusCode).toBe(404);
    expect(ApiErrorEnvelopeSchema.parse(disabledSchemaRes.json()).error.code).toBe(
      'NOT_FOUND',
    );

    // 5. Locality search prioritizes Thiruvananthapuram launch localities and resolves Manglish aliases
    const locRes = await app.inject({
      method: 'GET',
      url: '/v1/localities/search?q=technopark&limit=5',
      headers: { 'accept-language': 'ml' },
    });
    expect(locRes.statusCode).toBe(200);
    const localities = (locRes.json().data as unknown[]).map((l) =>
      LocalityDtoSchema.parse(l),
    );
    expect(localities).toHaveLength(1);
    expect(localities[0]?.district).toBe('Thiruvananthapuram');
    expect(localities[0]?.name).toBe('കഴക്കൂട്ടം');
  });

  it('enforces OTP 3/15m rate limit, 5-attempt lock, OTP verification, refresh rotation, and full familyId revocation on token reuse', async () => {
    const { app, db, dispatchedOtps } = await createPhase0TestHarness({
      OTP_BYPASS_TEST_CODE: '424242',
    });
    openApps.push(app);

    // Verify fail-closed production guard on OTP_BYPASS_TEST_CODE
    expect(
      isOtpBypassMatch(
        { NODE_ENV: 'production', OTP_BYPASS_TEST_CODE: '424242' },
        '424242',
      ),
    ).toBe(false);
    expect(
      isOtpBypassMatch(
        { NODE_ENV: 'test', OTP_BYPASS_TEST_CODE: '424242' },
        '424242',
      ),
    ).toBe(true);

    // 1. Request OTP for phone #1 and lock it via 5 consecutive failed attempts
    const lockPhone = '+919876500001';
    const otpReqLock = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: lockPhone },
    });
    expect(otpReqLock.statusCode).toBe(200);
    const lockChallenge = OtpRequestResponseSchema.parse(otpReqLock.json().data);
    expect(lockChallenge.maskedPhone).toBe('+91******0001');

    const issuedLockOtp = dispatchedOtps[0]?.code ?? '';
    expect(issuedLockOtp).toMatch(/^\d{6}$/);
    const wrongOtp = issuedLockOtp === '111111' ? '222222' : '111111';

    // Attempts 1..4 -> 400 OTP_INVALID
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const failRes = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/verify',
        payload: { challengeId: lockChallenge.challengeId, otp: wrongOtp },
      });
      expect(failRes.statusCode).toBe(400);
      expect(ApiErrorEnvelopeSchema.parse(failRes.json()).error.code).toBe(
        'OTP_INVALID',
      );
    }

    // Attempt 5 -> locks challenge with 429 OTP_TOO_MANY_ATTEMPTS
    const fifthFail = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId: lockChallenge.challengeId, otp: wrongOtp },
    });
    expect(fifthFail.statusCode).toBe(429);
    expect(ApiErrorEnvelopeSchema.parse(fifthFail.json()).error.code).toBe(
      'OTP_TOO_MANY_ATTEMPTS',
    );

    // Attempt 6 even with the REAL OTP remains locked with 429 OTP_TOO_MANY_ATTEMPTS
    const sixthWithValid = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId: lockChallenge.challengeId, otp: issuedLockOtp },
    });
    expect(sixthWithValid.statusCode).toBe(429);
    expect(ApiErrorEnvelopeSchema.parse(sixthWithValid.json()).error.code).toBe(
      'OTP_TOO_MANY_ATTEMPTS',
    );

    // 2. Enforce 3 OTP requests / 15m per phone cap
    const ratePhone = '+919876500002';
    let latestChallengeId = '';
    for (let i = 0; i < 3; i += 1) {
      const r = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/request',
        payload: { phone: ratePhone },
      });
      expect(r.statusCode).toBe(200);
      latestChallengeId = r.json().data.challengeId as string;
    }
    const fourthOtpReq = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone: ratePhone },
    });
    expect(fourthOtpReq.statusCode).toBe(429);
    expect(ApiErrorEnvelopeSchema.parse(fourthOtpReq.json()).error.code).toBe(
      'OTP_TOO_MANY_ATTEMPTS',
    );

    // 3. Verify OTP using test bypass code -> creates User + Verification(PHONE, VERIFIED) + session
    const verifyOk = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId: latestChallengeId, otp: '424242' },
    });
    expect(verifyOk.statusCode).toBe(200);
    const session1 = AuthSessionResponseSchema.parse(verifyOk.json().data);
    expect(session1.isNewUser).toBe(true);
    expect(session1.refreshToken.startsWith('sx_rt_')).toBe(true);
    expect(session1.user.verifications).toContain('PHONE');
    expect(session1.user.phoneMasked).toBe('+91******0002');

    // Stored refresh token in DB is a SHA-256 hash, NEVER raw token
    const storedTokensAfterLogin = [...db.refreshTokens.values()];
    expect(storedTokensAfterLogin).toHaveLength(1);
    expect(storedTokensAfterLogin[0]?.tokenHash).not.toBe(session1.refreshToken);
    expect(storedTokensAfterLogin[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    const familyId = storedTokensAfterLogin[0]?.familyId ?? '';

    // 4. Legitimate refresh rotates rt1 -> rt2 in the same familyId
    const refresh1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: session1.refreshToken },
    });
    expect(refresh1.statusCode).toBe(200);
    const rotated = RefreshResponseSchema.parse(refresh1.json().data);
    expect(rotated.refreshToken).not.toBe(session1.refreshToken);
    expect(rotated.refreshToken.startsWith('sx_rt_')).toBe(true);

    // 5. REPLAY ATTACK: Presenting already-rotated rt1 revokes ENTIRE familyId (including rt2!) + emits SAFETY_ALERT
    const replayRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: session1.refreshToken },
    });
    expect(replayRes.statusCode).toBe(401);
    expect(ApiErrorEnvelopeSchema.parse(replayRes.json()).error.code).toBe(
      'UNAUTHORIZED',
    );

    const familyRows = [...db.refreshTokens.values()].filter(
      (t) => t.familyId === familyId,
    );
    expect(familyRows).toHaveLength(2);
    for (const row of familyRows) {
      expect(row.revokedAt).not.toBeNull();
      expect(row.revokeReason).toBe('REUSE_DETECTED');
    }

    const safetyAlerts = db.notifications.filter(
      (n) => n.userId === session1.user.id && n.type === 'SAFETY_ALERT',
    );
    expect(safetyAlerts).toHaveLength(1);

    // Confirm legitimate child token rt2 is ALSO now rejected because the entire family was revoked!
    const childAfterCompromise = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: rotated.refreshToken },
    });
    expect(childAfterCompromise.statusCode).toBe(401);
    expect(
      ApiErrorEnvelopeSchema.parse(childAfterCompromise.json()).error.code,
    ).toBe('UNAUTHORIZED');
  });

  it('supports Google OAuth sign-in, GET/PATCH /v1/me profile & quotas, POST/DELETE /v1/me/devices, and POST /v1/auth/logout', async () => {
    const { app, db, googleVerifier } = await createPhase0TestHarness();
    openApps.push(app);

    googleVerifier.registerToken('mock-google-id-token-valid-123456', {
      sub: 'google-sub-anjali-001',
      email: 'anjali@sellox.app',
      emailVerified: true,
      name: 'Anjali Menon',
      picture: 'https://cdn.onwaymarket.in/avatars/anjali.webp',
    });

    // 1. Google Sign-In
    const googleRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/google',
      payload: { idToken: 'mock-google-id-token-valid-123456' },
    });
    expect(googleRes.statusCode).toBe(200);
    const session = AuthSessionResponseSchema.parse(googleRes.json().data);
    expect(session.isNewUser).toBe(true);
    expect(session.user.displayName).toBe('Anjali Menon');
    expect(session.user.email).toBe('anjali@sellox.app');
    expect(session.user.verifications).toContain('EMAIL');

    const authHeaders = {
      authorization: `Bearer ${session.accessToken}`,
    };

    // 2. GET /v1/me returns profile, verification records, preferences, and quotas (including mcpDailyCallsLimit)
    const getMeRes = await app.inject({
      method: 'GET',
      url: '/v1/me',
      headers: authHeaders,
    });
    expect(getMeRes.statusCode).toBe(200);
    const meRaw = getMeRes.json().data;
    const meParsed = UserMeDtoSchema.parse(meRaw);
    expect(meParsed.displayName).toBe('Anjali Menon');
    expect(meParsed.quotas.activeListingsLimit).toBe(20);
    expect(meParsed.quotas.savedSearchesLimit).toBe(25);
    expect(meRaw.quotas.mcpDailyCallsLimit).toBe(600);

    // 3. PATCH /v1/me updates displayName, preferredLang, defaultLocationPrecision, quietHours, and alertPrefs
    const patchMeRes = await app.inject({
      method: 'PATCH',
      url: '/v1/me',
      headers: authHeaders,
      payload: {
        displayName: 'Anjali M. Nair',
        preferredLang: 'ml',
        defaultLocationPrecision: 'EXACT',
        quietHours: {
          enabled: true,
          startIst: '22:30',
          endIst: '06:30',
        },
        alertPrefs: {
          newMatch: false,
          priceDrop: true,
        },
      },
    });
    expect(patchMeRes.statusCode).toBe(200);
    const updatedMe = UserMeDtoSchema.parse(patchMeRes.json().data);
    expect(updatedMe.displayName).toBe('Anjali M. Nair');
    expect(updatedMe.language).toBe('ml');
    expect(updatedMe.preferences.defaultLocationPrecision).toBe('EXACT');
    expect(updatedMe.preferences.quietHours).toEqual({
      enabled: true,
      startIst: '22:30',
      endIst: '06:30',
    });
    expect(updatedMe.preferences.notifications.newMatch).toBe(false);
    expect(updatedMe.preferences.notifications.priceDrop).toBe(true);

    // 4. POST /v1/me/devices & DELETE /v1/me/devices/:id
    const regDeviceRes = await app.inject({
      method: 'POST',
      url: '/v1/me/devices',
      headers: authHeaders,
      payload: {
        deviceId: 'pixel-9-install-001',
        pushToken: 'fcm_token_abcdef1234567890_sellox_device',
        platform: 'android',
        appVersion: '1.0.0',
        locale: 'ml',
      },
    });
    expect(regDeviceRes.statusCode).toBe(200);
    const deviceDto = UserDeviceDtoSchema.parse(regDeviceRes.json().data);
    expect(deviceDto.platform).toBe('ANDROID');
    expect(deviceDto.locale).toBe('ml');

    const delDeviceRes = await app.inject({
      method: 'DELETE',
      url: `/v1/me/devices/${deviceDto.id}`,
      headers: authHeaders,
    });
    expect(delDeviceRes.statusCode).toBe(200);
    expect(delDeviceRes.json().data).toEqual({ deleted: true });

    // Deleting an already-deactivated device returns 404 NOT_FOUND
    const delAgainRes = await app.inject({
      method: 'DELETE',
      url: `/v1/me/devices/${deviceDto.id}`,
      headers: authHeaders,
    });
    expect(delAgainRes.statusCode).toBe(404);

    // 5. POST /v1/auth/logout revokes session refresh token family
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/logout',
      headers: authHeaders,
      payload: { refreshToken: session.refreshToken },
    });
    expect(logoutRes.statusCode).toBe(200);
    expect(logoutRes.json().data).toEqual({ loggedOut: true });

    const userTokens = [...db.refreshTokens.values()].filter(
      (t) => t.userId === session.user.id,
    );
    expect(userTokens.every((t) => t.revokedAt !== null)).toBe(true);
  });
});
